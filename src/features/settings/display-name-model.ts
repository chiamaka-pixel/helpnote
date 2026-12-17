export const DISPLAY_NAME_DEFAULT = "Julia Kenneth";
export const DISPLAY_NAME_MAX = 64;
export const DISPLAY_NAME_METADATA_KEY = "helpnote_display_name";

// Unicode letters, emoji (including ZWJ sequences), underscores, spaces,
// and punctuation are accepted. Control and directional override characters aren't.
function hasDisallowedCharacters(value: string): boolean {
  return Array.from(value).some(character => {
    const code = character.codePointAt(0) ?? 0;
    return code <= 31 || (code >= 127 && code <= 159) ||
      (code >= 0x2028 && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);
  });
}

export function validateDisplayName(input: string): { value: string; error: string } {
  const value = input.trim();
  if (!value) return { value, error: "Enter a display name." };
  if (hasDisallowedCharacters(input)) return { value, error: "Use one line without control characters." };
  if (Array.from(value).length > DISPLAY_NAME_MAX) {
    return { value, error: "Use up to 64 characters. Some emojis count as more than one." };
  }
  return { value, error: "" };
}

export function displayNameFromMetadata(value: unknown): string {
  if (typeof value !== "string") return DISPLAY_NAME_DEFAULT;
  const checked = validateDisplayName(value);
  return checked.error ? DISPLAY_NAME_DEFAULT : checked.value;
}
