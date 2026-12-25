# Agent entry point

Before changing or publishing this project, read [AUTHENTICATION_HUB.md](AUTHENTICATION_HUB.md). It names the official service paths, the local mirrors, how to check each authenticated session, and the publish order.

For Apps Script, `apps-script/local/` is the authoritative local mirror of the live project. Read the live project through the official Apps Script API before modifying it, preserve every remote file and feature, then update this mirror from the successful API result. Never replace the remote project with a stale checkout. `.clasp.json` contains the project I