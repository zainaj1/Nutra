import { Paths } from 'expo-file-system';
import { validateFilename } from '../src/lib/storage/filename';

it.each(['plan.json', '🥕 café.json', 'a#b.json', 'plan-intent-user-https%3A%2F%2Fexample.com.json', '%2e%2e%2fsecret'])('keeps %s inside the native document directory with its literal filename', filename => {
    validateFilename(filename);
    const uri = Paths.join('file:///documents/', filename);
    expect(decodeURIComponent(new URL(uri).pathname)).toBe(`/documents/${filename}`);
});
