import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import globals from "globals";
import { defineConfig } from "eslint/config";

const IDENTIFIER_IGNORE_PATTERN = "^_+$";

const BANNED_SERVERSIDE_IDENTIFIERS = [
    ["Class", "Do not use the Class object, use definitionMap instead."],
    ["global", "Do not use the global object, use ES6 imports and exports instead."],
    ["require", "Do not use CommonJS imports, use ES6 imports instead."],
    ["module", "Do not use CommonJS exports, use ES6 exports instead."],
    ["__dirname", "Do not use '__dirname', use 'import.meta.dirname' instead."]
];

const BANNED_GENERAL_PATTERNS = [{
    selector: "SequenceExpression",
    message: "Do not use commas to separate statements, this is bad practice."
},
...["Arrow", ""].map((prefix) => ({
    // https://astexplorer.net/
    // you must have a degree in AST-ology to
    // understand how to edit this selector!
    selector: `CallExpression[callee.type=${prefix}FunctionExpression]`,
    message: "Don't use Immediately Invoked Function Expressions (IIFEs)"
}))];

export default defineConfig([{
    files: ["server/**/*.{js,mjs,ts}"],
    rules: {
        "no-restricted-syntax": [
            "error",
            ...BANNED_GENERAL_PATTERNS,
            ...BANNED_SERVERSIDE_IDENTIFIERS.map(([name, message]) => ({
                selector: `Identifier[name='${name}']`,
                message
            }))
        ]
    }
}, {
    files: ["**/*.{js,mjs,ts}"],
    plugins: {
        js,
        "@stylistic": stylistic
    },
    extends: ["js/recommended"],
    languageOptions: {
        globals: {
            ...globals.browser,
            ...globals.bunBuiltin
        }
    },
    rules: {
        "consistent-return": "error",
        "curly": "error",
        // "id-length": ["error", {
        //     properties: "never"
        // }],
        "max-depth": ["error", 4],
        "no-control-regex": "off",
        "no-fallthrough": ["error", {
            allowEmptyCase: true
        }],
        "no-implicit-coercion": "error",
        "no-return-assign": "error",
        "no-restricted-syntax": ["error", ...BANNED_GENERAL_PATTERNS],
        "no-throw-literal": "error",
        "no-unreachable": "error",
        "no-unused-vars": ["error", {
            argsIgnorePattern: IDENTIFIER_IGNORE_PATTERN,
            caughtErrorsIgnorePattern: IDENTIFIER_IGNORE_PATTERN,
            varsIgnorePattern: IDENTIFIER_IGNORE_PATTERN
        }],
        "no-var": "error",
        "one-var": ["error", "never"],
        "prefer-const": "error",
        "prefer-template": "error",
        "@stylistic/array-bracket-spacing": ["error", "never"],
        "@stylistic/arrow-spacing": ["error", {
            before: true,
            after: true
        }],
        "@stylistic/arrow-parens": ["error", "always"],
        "@stylistic/block-spacing": ["error", "always"],
        "@stylistic/brace-style": ["error", "1tbs"],
        "@stylistic/comma-dangle": ["error", "never"],
        "@stylistic/comma-spacing": ["error", {
            before: false,
            after: true
        }],
        "@stylistic/comma-style": ["error", "last"],
        "@stylistic/indent": ["error", 4],
        "@stylistic/indent-binary-ops": ["error", 4],
        "@stylistic/linebreak-style": ["error", "unix"],
        "@stylistic/lines-between-class-members": ["error", {
            enforce: [{
                blankLine: "always",
                prev: "method",
                next: "method"
            }]
        }],
        "@stylistic/max-statements-per-line": ["error", {
            max: 1
        }],
        "@stylistic/no-extra-semi": "error",
        "@stylistic/no-mixed-spaces-and-tabs": "error",
        "@stylistic/no-trailing-spaces": "error",
        "@stylistic/one-var-declaration-per-line": "error",
        "@stylistic/quotes": ["error", "double"],
        "@stylistic/semi": ["error", "always"],
        "@stylistic/space-before-blocks": ["error", "always"],
        "@stylistic/space-before-function-paren": ["error", {
            anonymous: "never",
            named: "never",
            asyncArrow: "always",
            catch: "always"
        }],
        "@stylistic/space-in-parens": ["error", "never"],
        "@stylistic/space-infix-ops": ["error"],
        "@stylistic/switch-colon-spacing": ["error", {
            after: true,
            before: false
        }],
        "@stylistic/template-curly-spacing": "error"
    }
}]);
