/** What a commit changes is put in order first. The rest of the checks run on GitHub. */
export default {
  '*.{ts,tsx,js,mjs}': ['eslint --fix --no-warn-ignored', 'prettier --write'],
  '*.{css,json,md,yml}': 'prettier --write',
};
