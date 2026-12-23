# Architecture (`architecture`)

An architecture diagram shows services with icons and the connections between them.

## Groups, services and links

`service` draws a picture with a name below, and the picture is named in `[ ]`. `group` with `{ }` frames services that run in one place. `-->` links two services.

| Picture      | Meaning  |
| ------------ | -------- |
| `[server]`   | Server   |
| `[database]` | Database |
| `[disk]`     | Files    |
| `[cloud]`    | Cloud    |
| `[internet]` | Internet |

```pluvaelia
architecture
service net as Internet [internet]
group cloud as Cloud {
  service api as API [server]
  service db as Database [database]
  service disk as Files [disk]
}
net --> api
api --> db
api --> disk
```

## Direction, words and junctions

`TB` in the first line draws from top to bottom. Words after the colon stand on the link. `junction` is a point where several links meet, and a color goes at the end of a line.

```pluvaelia
architecture TB
service web as Web [server]
service app as Mobile app [internet]
junction meet
group back as Services #dbeafe {
  service api as Orders [server]
  service db as Data [database]
}
web --> meet
app --> meet
meet --> api : HTTPS
api --> db
```
