import { Platform } from 'react-native';

import { AndroidStorage } from './android-storage';
import { FileStorage } from './file-storage';
import { IOSStorage } from './ios-storage';
import { StorageError } from './storage-adapter';
import { WebStorage } from './web-storage';

export { FileStorage } from './file-storage';
export { StorageError } from './storage-adapter';
export type { StorageAdapter, StorageErrorCode } from './storage-adapter';

/** Select and instantiate one adapter when the storage service is created. */
export function createFileStorage(platform: string = Platform.OS): FileStorage {
    switch (platform) {
        case 'ios':
            return new FileStorage(new IOSStorage());
        case 'android':
            return new FileStorage(new AndroidStorage());
        case 'web':
            return new FileStorage(new WebStorage());
        default:
            throw new StorageError('unsupported-platform', `File storage is unsupported on ${platform}`);
    }
}

/** Pages share this instance so platform selection happens only once. */
export const fileStorage = createFileStorage();
