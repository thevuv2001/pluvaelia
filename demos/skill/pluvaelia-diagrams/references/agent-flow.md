# AI agents (`agentflow`)

An agent flow shows which AI agents work together, their tasks and the tools they use.

## Agents, tasks and tools

`agent` with `{ }` frames what one agent does. The kind in front says what a part is, and `-->` is the next step, with words after the colon.

| Kind                            | Meaning                                   |
| ------------------------------- | ----------------------------------------- |
| `agent`                         | Works on its own with a model             |
| `task`                          | One piece of work                         |
| `tool`                          | Something an agent can call               |
| `input`, `document`, `database` | What goes in, is read or kept             |
| `decision`, `person`            | Where the way splits, or a person decides |
| `action`                        | Something sent or published               |

```pluvaelia
agentflow
person user as User
agent team as Research team {
  agent plan as Planner
  tool search as Web search
  task write as Write the report
  decision ok as Enough?
}
document out as Report
user --> plan : question
plan --> search
search --> ok
ok --> plan : not yet
ok --> write : yes
write --> out
```
