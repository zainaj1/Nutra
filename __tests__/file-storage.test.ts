import { FileStorage } from '../src/lib/storage/file-storage';
import { StorageError, type StorageAdapter, type StorageErrorCode } from '../src/lib/storage/storage-adapter';

function mockAdapter(): jest.Mocked<StorageAdapter> {
    return { read: jest.fn(), write: jest.fn(), deleteMatching: jest.fn() };
}

describe('FileStorage', () => {
    it.each(['saved contents', '', undefined])('returns read results unchanged: %s', async contents => {
        const adapter = mockAdapter();
        adapter.read.mockResolvedValue(contents);
        const storage = new FileStorage(adapter);

        await expect(storage.read('plan.json')).resolves.toBe(contents);
        expect(adapter.read).toHaveBeenCalledWith('plan.json');
        expect(adapter.read).toHaveBeenCalledTimes(1);
        expect(adapter.write).not.toHaveBeenCalled();
    });

    it('passes the filename and contents to the adapter', async () => {
        const adapter = mockAdapter();
        adapter.write.mockResolvedValue(undefined);

        await expect(new FileStorage(adapter).write('plan.json', '')).resolves.toBeUndefined();
        expect(adapter.write).toHaveBeenCalledWith('plan.json', '');
        expect(adapter.write).toHaveBeenCalledTimes(1);
        expect(adapter.read).not.toHaveBeenCalled();
    });

    it('waits for the adapter to finish writing', async () => {
        const adapter = mockAdapter();
        let finish!: () => void;
        adapter.write.mockReturnValue(new Promise<void>(resolve => { finish = resolve; }));
        const completed = jest.fn();
        const pending = new FileStorage(adapter).write('plan.json', '{}').then(completed);
        await Promise.resolve();
        expect(completed).not.toHaveBeenCalled();
        finish();
        await pending;
        expect(completed).toHaveBeenCalledTimes(1);
    });

    describe.each(['read', 'write'] as const)('%s failures', operation => {
        const codes: StorageErrorCode[] = [
            'permission-denied', 'conflict', 'storage-full', 'unavailable',
            'invalid-path', 'unsupported-platform', 'unknown',
        ];

        function invoke(storage: FileStorage) {
            return operation === 'read' ? storage.read('plan.json') : storage.write('plan.json', '{}');
        }

        it.each(codes)('preserves %s errors without retrying or treating them as missing files', async code => {
            const adapter = mockAdapter();
            const original = new Error('platform failure');
            const error = new StorageError(code, 'Storage failed', original);
            adapter[operation].mockRejectedValue(error);

            await expect(invoke(new FileStorage(adapter))).rejects.toBe(error);
            expect(error).toBeInstanceOf(Error);
            expect(error.name).toBe('StorageError');
            expect(error.code).toBe(code);
            expect(error.message).toBe('Storage failed');
            expect(error.originalError).toBe(original);
            expect(adapter[operation]).toHaveBeenCalledTimes(1);
        });

        it.each([new Error('unexpected failure'), 'failure', null, undefined])(
            'normalizes an unclassified rejection (%s) and retains its cause', async original => {
                const adapter = mockAdapter();
                adapter[operation].mockRejectedValue(original);
                const pending = invoke(new FileStorage(adapter));

                await expect(pending).rejects.toBeInstanceOf(StorageError);
                await expect(pending).rejects.toMatchObject({
                    code: 'unknown', message: `Failed to ${operation} file`, originalError: original,
                });
                expect(adapter[operation]).toHaveBeenCalledTimes(1);
            },
        );

        it('normalizes synchronous adapter exceptions too', async () => {
            const adapter = mockAdapter();
            const original = new Error('synchronous failure');
            adapter[operation].mockImplementation(() => { throw original; });
            await expect(invoke(new FileStorage(adapter))).rejects.toMatchObject({
                code: 'unknown', originalError: original,
            });
        });
    });
});
