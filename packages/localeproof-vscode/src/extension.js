"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const localeproof_core_1 = require("localeproof-core");
function activate() {
    // Scaffold: extension activates and exposes the core version.
    console.log(`LocaleProof extension activated (core ${localeproof_core_1.CORE_VERSION})`);
}
function deactivate() { }
