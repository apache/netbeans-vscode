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
import Mocha = require('mocha');
import * as vscode from 'vscode';
import { completionFile } from './testDirectories';

export async function runMocha(testsRoot: string): Promise<void> {
    console.log(`Testing VS Code ${vscode.version} (Node ${process.versions.node})`);
    const mocha = new Mocha({ ui: 'tdd', color: true, timeout: 60000 });
    const files = fs.readdirSync(testsRoot).filter(file => file.endsWith('.test.js')).sort();
    if (!files.length) {
        throw new Error(`No test files found in ${testsRoot}`);
    }

    // Give the extension host time to initialize before loading the test modules.
    await new Promise(resolve => setTimeout(resolve, 3000));
    for (const file of files) {
        mocha.addFile(path.join(testsRoot, file));
    }
    await new Promise<void>((resolve, reject) => {
        const runner = mocha.run(failures => {
            if (failures) {
                reject(new Error(`${failures} tests failed in ${testsRoot}`));
            } else if (!runner.stats?.passes) {
                reject(new Error(`No tests passed in ${testsRoot}`));
            } else {
                resolve();
            }
        });
    });
    if (process.env.NB_TEST_SESSION) {
        fs.writeFileSync(completionFile, process.env.NB_TEST_SESSION, { flag: 'wx' });
    }
}
