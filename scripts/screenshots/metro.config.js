// Same bundle as the app, except that Clerk is replaced by a stub. Used only by take.mjs.
const path = require('path');
const config = require('../../metro.config.js');

const resolveApp = config.resolver.resolveRequest;
const stub = path.join(__dirname, 'app-stub.js');

config.cacheVersion = 'screenshots';
config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName === '@clerk/expo' || moduleName.startsWith('@clerk/expo/')) {
        return { type: 'sourceFile', filePath: stub };
    }
    return (resolveApp ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
