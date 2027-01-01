// Censor a displayed name the way arras does: every ASCII lowercase letter
// becomes '*', everything else is copied through.
export function censorText(text) {
    return text == null ? text : text.replace(/[a-z]/g, "*");
}
