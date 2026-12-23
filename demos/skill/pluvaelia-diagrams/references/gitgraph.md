# Git graph (`gitGraph`)

A Git graph shows commits, branches and merges.

## Commits, branches and merges

The graph starts on `main`. `commit` adds a commit to the current branch. `branch` creates a branch and moves to it, `checkout` moves to an existing one, and `merge` brings a branch into the current one.

```pluvaelia
gitGraph
commit
commit
branch feature
commit
commit
checkout main
merge feature
commit
```

## Messages, tags and colors

The message stands behind `commit`, a tag in `[ ]` and a color at the end. A color behind `branch` paints the whole branch. `TB` in the first line draws downwards.

```pluvaelia
gitGraph
commit First version
branch develop #7c3aed
commit Add search
commit Fix paging
checkout main
merge develop [v1.0]
commit Hotfix [v1.0.1] #orange
```

## Cherry-pick and revert

Give a commit a name with `@name`. `cherry-pick @name` copies it into the current branch, and `revert @name` takes it back.

```pluvaelia
gitGraph
commit Release 1.0
branch develop
commit New layout @layout
commit Security fix @fix
checkout main
cherry-pick @fix
commit Release 1.0.1
checkout develop
revert @layout
```
