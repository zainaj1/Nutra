import type { GetToken } from '@/src/lib/authenticated-fetch';
import type { HomeRecipes, Recipe } from '../types';
import { forgetRecipes, getRememberedPlan, rememberRecipes, withChangedRecipes } from './recipe-cache';
import { loadHomeRecipes } from './recipes-api';

type Listener = (snapshot: HomeRecipes) => void;
const latest = new Map<string, HomeRecipes>();
const listeners = new Map<string, Set<Listener>>();
const revisions = new Map<string, number>();
const pending = new Map<string, Promise<HomeRecipes>>();

/** Retain the latest successful update while an inactive tab disconnects its effects. */
export function getLatestRecipeSync(userId: string): HomeRecipes | undefined {
    return latest.get(userId);
}

function publish(userId: string, snapshot: HomeRecipes): void {
    latest.set(userId, snapshot);
    listeners.get(userId)?.forEach(listener => listener(snapshot));
}

export function subscribeToRecipeSync(userId: string, listener: Listener): () => void {
    const subscribers = listeners.get(userId) ?? new Set<Listener>();
    subscribers.add(listener);
    listeners.set(userId, subscribers);
    return () => {
        subscribers.delete(listener);
        if (!subscribers.size) listeners.delete(userId);
    };
}

/** Invalidate old sync requests so deleted cards cannot be restored by a late response. */
export function clearRecipeCards(userId: string): void {
    discardPendingSync(userId);
    forgetRecipes(userId);
    publish(userId, { recipes: [], meals: [], planSetup: false, generationId: null });
}

/** Show recipes that the server has just changed on every page. */
export function publishChangedRecipes(userId: string, getToken: GetToken, planId: string, changed: Recipe[]): void {
    // It may have read the plan before the change.
    discardPendingSync(userId);
    const plan = getRememberedPlan(userId, planId);
    if (plan) rememberRecipes(userId, { ...plan, recipes: withChangedRecipes(plan.recipes, changed) });
    // Lists keep what they show if this fails.
    void syncRecipes(userId, getToken).catch(() => undefined);
}

function discardPendingSync(userId: string): void {
    revisions.set(userId, (revisions.get(userId) ?? 0) + 1);
    pending.delete(userId);
}

/** Manual sync always asks for the signed-in user's current backend plan. */
export function syncRecipes(userId: string, getToken: GetToken): Promise<HomeRecipes> {
    const existing = pending.get(userId);
    if (existing) return existing;
    const revision = revisions.get(userId) ?? 0;
    const request = loadHomeRecipes(getToken).then(snapshot => {
        // Publish only a fully validated result; errors never clear existing cards.
        if ((revisions.get(userId) ?? 0) === revision) {
            publish(userId, snapshot);
        }
        return snapshot;
    });
    pending.set(userId, request);
    const release = () => { if (pending.get(userId) === request) pending.delete(userId); };
    void request.then(release, release);
    return request;
}
