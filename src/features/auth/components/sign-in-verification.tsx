import { useSignInCode } from '../hooks/use-sign-in-code';
import { CodeVerification } from './code-verification';

export function SignInVerification({ onStartOver }: { onStartOver?: () => void }) {
    const { startOver, ...step } = useSignInCode();

    function leave() {
        startOver();
        onStartOver?.();
    }

    return <CodeVerification {...step} leaveLabel="Start over" onLeave={leave} />;
}
