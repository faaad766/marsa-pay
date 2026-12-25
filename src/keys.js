// Keys come from the environment. None are stored in this project.
exports.vaultPublic = () => process.env.VAULT_PUBLIC_KEY;
exports.vaultPrivate = () => process.env.VAULT_PRIVATE_KEY;
exports.tokenPublic = () => process.env.TOKEN_PUBLIC_KEY;
exports.tokenPrivate = () => process.env.TOKEN_PRIVATE_KEY;
