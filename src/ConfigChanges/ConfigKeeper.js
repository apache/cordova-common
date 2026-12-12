/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 *
*/

const path = require('path');
const ConfigFile = require('./ConfigFile');

/******************************************************************************
* ConfigKeeper class
*
* Used to load and store config files to avoid re-parsing and writing them out
* multiple times.
*
* Resolve each target only once, but share a single mutable ConfigFile across
* all targets that resolve to the same path.
******************************************************************************/
class ConfigKeeper {
    constructor (project_dir, plugins_dir) {
        this.project_dir = project_dir;
        this.plugins_dir = plugins_dir;
        this._targets = new Map();
        this._cache = new Map();
    }

    get (project_dir, platform, file) {
        // This fixes a bug with older plugins - when specifying config xml instead of res/xml/config.xml
        // https://issues.apache.org/jira/browse/CB-6414
        if (file === 'config.xml' && platform === 'android') {
            file = 'res/xml/config.xml';
        }

        const target = path.join(project_dir, platform, file);
        if (!this._targets.has(target)) {
            const filepath = ConfigFile.resolveConfigFilePath(project_dir, platform, file);
            const key = path.resolve(filepath);
            if (!this._cache.has(key)) {
                this._cache.set(key, new ConfigFile(project_dir, platform, file, filepath));
            }
            this._targets.set(target, this._cache.get(key));
        }

        return this._targets.get(target);
    }

    save_all () {
        this._cache.forEach(config_file => {
            if (config_file.is_changed) config_file.save();
        });
    }
}

module.exports = ConfigKeeper;
