/*
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import * as fs from 'fs';
import * as path from 'path';
import { downloadAndUnzipVSCode, runTests } from '@vscode/test-electron';
import { completionFile, resetTestDirectory } from './testDirectories';

async function main() {
    const extensionDevelopmentPath = path.resolve(__dirname, '../..');
    const version = process.env.VSCODE_TEST_VERSION || 'stable';
    const vscodeExecutablePath = await downloadAndUnzipVSCode(version);

    for (const [suite, fixture] of [['suite', 'ws'], ['launcher', 'test-projects/test-app']] as const) {
        console.log(`Starting ${suite} tests with VS Code ${version}`);
        await runTests({
            vscodeExecutablePath,
            extensionDevelopmentPath,
            extensionTestsPath: path.join(__dirname, suite, 'index'),
            extensionTestsEnv: {
                // A parent editor may have launched this process as a Node helper.
                ELECTRON_RUN_AS_NODE: undefined,
                ENABLE_CONSOLE_LOG: 'true',
                NB_TEST_SESSION: suite,
                netbeans_extra_options: `-J-Dproject.limitScanRoot=${path.dirname(__dirname)} -J-Dnetbeans.logger.console=true`
            },
            enableWorkspaceTrust: false,
            launchArgs: [
                '--disable-extensions',
                '--extensions-dir', resetTestDirectory('vscode/exts'),
                '--user-data-dir', resetTestDirectory('vscode/user'),
                resetTestDirectory(fixture)
            ]
        });
        // The editor can exit successfully without running the test module.
        if (!fs.existsSync(completionFile) || fs.readFileSync(completionFile, 'utf8') !== suite) {
            throw new Error(`VS Code exited before completing the ${suite} tests`);
        }
    }
}

main().catch(error => {
    console.error('Failed to run tests', error);
    process.exitCode = 1;
});
