/*
 * The ReUI code block can color code with shiki. Studio colors Pluvaelia code itself and hands the
 * finished lines over, so shiki is never called and its language files stay out of the build.
 */
const unavailable = () => {
  throw new Error('shiki is not part of Pluvaelia Studio');
};
export const createCssVariablesTheme = unavailable as (options: unknown) => never;
export const createHighlighterCore = unavailable as (options: unknown) => never;
// The type says that it takes options, which the function itself does not.
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
export const createJavaScriptRegexEngine = unavailable as (options?: unknown) => never;
export type ShikiTransformer = Record<string, unknown>;
export default [];
