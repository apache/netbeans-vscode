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

// The runner recreates this profile for every Extension Host session.
export const completionFile = path.join(__dirname, 'vscode', 'user', 'tests-passed');

type Fixture = 'ws' | 'test-projects/test-app' | 'vscode/exts' | 'vscode/user';

// VS Code can also invoke these hooks directly from a launch configuration.
// Never delete a user's project or follow a redirected fixture directory.
export function resetTestDirectory(fixture: Fixture, actual = path.join(__dirname, fixture)): string {
    const extension = fs.realpathSync(path.resolve(__dirname, '../..'));
    const expected = path.join(extension, 'out', 'test', fixture);
    if (path.resolve(actual) !== expected) {
        throw new Error(`Refusing to clean unexpected workspace ${actual}`);
    }
    // Check each parent before creating anything beneath it.
    let directory = extension;
    for (const part of ['out', 'test', ...fixture.split('/')]) {
        directory = path.join(directory, part);
        fs.mkdirSync(directory, { recursive: true });
        if (fs.realpathSync(directory) !== directory) {
            throw new Error(`Refusing to clean redirected directory ${directory}`);
        }
    }
    fs.rmSync(expected, { recursive: true, force: true, maxRetries: 3 });
    fs.mkdirSync(expected);
    return expected;
}
