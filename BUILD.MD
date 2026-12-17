# Developing NetBeans based Extension for VS Code

<!--

    Licensed to the Apache Software Foundation (ASF) under one
    or more contributor license agreements.  See the NOTICE file
    distributed with this work for additional information
    regarding copyright ownership.  The ASF licenses this file
    to you under the Apache License, Version 2.0 (the
    "License"); you may not use this file except in compliance
    with the License.  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing,
    software distributed under the License is distributed on an
    "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
    KIND, either express or implied.  See the License for the
    specific language governing permissions and limitations
    under the License.

-->

## Prerequisities

- JDK, version 21 or later
- Ant, latest version
- Maven, latest version
- Node.js 24 LTS (24.5 or later) with npm 11. CI uses Node.js 24.24.0.


## Getting the Code

```bash
$ git clone --recurse-submodules https://github.com/apache/netbeans-vscode.git
$ cd netbeans-vscode
netbeans-vscode$ git submodule update --init
```

## Building

To build the VS Code extension invoke:

```bash
netbeans-vscode$ ant build-netbeans
netbeans-vscode$ ant build-vscode-ext
```
The resulting VSCode extension is then generated in the `build` directory -
a file with the `.vsix` extension.
The typical file name is `apache-netbeans-java-0.1.0.vsix` - the version can be
changed by using the `-Dvsix.version=x.y.z` property - that's what
[continuous integration server](https://ci-builds.apache.org/job/Netbeans/job/netbeans-vscode/)
and release builders do.

### Building for Development

If you want to develop the extension, use these steps for building instead:

```bash
netbeans-vscode$ ant build-lsp-server
netbeans-vscode$ cd vscode
vscode$ npm ci
vscode$ npm run compile
```

This target is faster than building the `.vsix` file. Find the instructions
for running and debugging below.

### Cleaning

Often it is also important to properly clean everything. Use:

```bash
netbeans-vscode$ ant clean-vscode-ext
netbeans-vscode$ cd netbeans
netbeans$ ant clean
```

### Testing

Run these commands from the repository root with the NetBeans submodule checked out.

```bash
ant build-netbeans
ant build-vscode-ext
ant test-vscode-ext
```

The test target expects the extension to have been built. It runs the Java
integration tests in the `nbcode` suite, then `npm test` in `vscode`.
The upstream language server's [ServerTest](https://github.com/apache/netbeans/blob/master/java/java.lsp.server/test/unit/src/org/netbeans/modules/java/lsp/server/protocol/ServerTest.java)
runs separately.

The npm runner downloads VS Code Stable into `vscode/.vscode-test` and
launches two Extension Hosts. The first runs the extension and Explorer
tests. The second runs the Micronaut launcher tests. Both load the development
directory and use disposable workspaces and profiles under `vscode/out/test`.
On headless Linux use `xvfb-run -a ant test-vscode-ext`.

After a TypeScript change, reuse the existing Java distribution. For example,
to select a specific VS Code version for both sessions, run the following
from the repository root.

```bash
cd vscode
npm run compile
VSCODE_TEST_VERSION=1.151.0 npm test
```

### Updating npm dependencies

The extension uses `vscode/package-lock.json`. Ant installs the packaging CLI
separately in `build/vsce` using the manifest and lockfile in `tools/vsce`.
Update each lockfile from its own directory with npm 11. Use
`npm install --package-lock-only --omit-lockfile-registry-resolved` to avoid
embedding local registry URLs. The scoped glob and minimatch overrides can
be removed when the parent packages resolve patched versions themselves.

```bash
(cd vscode && npm audit --package-lock-only --omit=dev)
(cd vscode && npm audit --package-lock-only)
(cd tools/vsce && npm audit --package-lock-only)
```

Check the installed VSIX as well. A development host can load dependencies
that are absent from the archive. Keep the webview's bundled libraries and
assets covered by the packaged licenses when changing production dependencies.

## Running and Debugging

To use the extension created for developement you can run VS Code with
following parameter:

```bash
vscode$ code --extensionDevelopmentPath=`pwd` path_to_project
```

Or you can open the `vscode` folder in `code` directly and use **F5** to
debug the extension's *typescript code*.

To debug the *Java code*, use following prepared script to launch `code` with
necessary arguments:

```bash
vscode$ npm run nbcode
```
The script needs to have `code` and JDK available on classpath. It prints
out the command it attempts to invoke. One can either copy the command and
alter it, when necessary, but one can also provide extra arguments after `--`.
For example to add extra modules while debugging the NetBeans part
```bash
vscode$ npm run nbcode -- -J-Dnetbeans.extra.dirs=/path/to/extension
```

The JPDA protocol listens on port 8000. Connect to the process with Java debugger,
setup all breakpoints. To start from a clean state the following
[CLI options](https://code.visualstudio.com/docs/editor/command-line)
are being passed to the `code` by default:
- `--user-data-dir` - clean any user settings with this option
- `--extensions-dir` - avoid 3rd party extensions using this option

The script also instructs the system to print messages (stderr, out) to the console
by adding `-J-Dnetbeans.logger.console=true` to the npm commandline.
This has the same effect as `netbeans.verbose = true` settings in the vscode.
Following summary is printed when using `npm run nbcode`:

```bash
Launching `code` with following arguments:
  --extensionDevelopmentPath=/netbeans-vscode/vscode
  --user-data-dir=/netbeans-vscode/vscode/out/userdir
  --extensions-dir=/netbeans-vscode/vscode/out/extdir
and following additional environment variables:
  netbeans_debug=-J-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=8000
```

With such a summary of arguments passed `code` to
the code as well as environment variables additionally provided to the process one can
fully understand what the script is doing. The `netbeans_debug` variable is only added
if not already specified. As such one can fully control the debugging arguments by
defining the variable before executing the `npm` script:
```bash
netbeans_debug=-J-agentlib:jdwp=transport=dt_socket,server=y,suspend=y,address=7777 npm run nbcode
```

<!--
### NBLS userdir locations

The default userdir location is inside the **global** vscode settings location:
- on Linux: `~/.config/Code/User/globalStorage/asf.apache-netbeans-java/userdir
- on MacOS X: ~/Library/Application Support/Code/User/globalStorage/asf.apache-netbeans-java/userdir

When the environment variable `nbcode_userdir` (to e.g. `/tmp/foo`) is set when starting vscode or nbcode (npm run nbcode), the userdir will point to `/tmp/foo/userdir`.

### Debugging separately from global NBLS
By default the extension uses **global** userdir of the **global** vscode instance and uses NBLS data in there. In case this is not desired, the `launch.json` must be changed:
```
			"env": {
				"nbcode_userdir": "/path/to/development/area"
			}
```
When using _standalone NBLS_ at the same time, the NBLS must be started as
```bash
vscode$ user_data_dir=/path/to/development/area npm run nbcode -- --jdkhome /jdk -J-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=8000
```
This way the NBLS will use a separate config/cache directory and will not interfere with the default / global installation.
-->

### LSP protocol tracing
Messages from the LSP protocol can be displayed in vscode by setting `java.trace.server = verbose` setting in vscode JSON settings. Sometimes it may be needed to record LSP requests and responses in the debug output log stream from the Apache NetBeans language server so that requests are properly ordered with logs from executed actions. This can be enabled on language server startup by adding `-J-Dorg.netbeans.modules.java.lsp.server.lsptrace.level=FINEST`
to the NBLS commandline.
