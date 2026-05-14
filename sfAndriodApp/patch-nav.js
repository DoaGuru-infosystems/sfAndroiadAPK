/**
 * patch-nav.js
 * 
 * Run this script after any `npm install` to restore the missing
 * usePreventRemove.js file that is absent from the @react-navigation/core@7.17.2
 * npm package due to an incomplete publish.
 * 
 * Usage: node patch-nav.js
 */

const fs = require('fs');
const path = require('path');

const targetFile = path.join(
  __dirname,
  'node_modules',
  '@react-navigation',
  'core',
  'lib',
  'module',
  'usePreventRemove.js'
);

const content = `"use strict";

import * as React from 'react';
import { PreventRemoveContext } from './PreventRemoveContext.js';

/**
 * Hook to prevent navigation from happening.
 * Manually restored - file was missing from @react-navigation/core@7.17.2 npm publish.
 */
export function usePreventRemove(preventRemove, callback) {
  const context = React.useContext(PreventRemoveContext);
  const id = React.useId ? React.useId() : String(Math.random());

  React.useEffect(() => {
    if (context && context.setPreventRemove) {
      context.setPreventRemove(id, preventRemove, callback);
      return () => {
        context.setPreventRemove(id, false, undefined);
      };
    }
  }, [callback, context, id, preventRemove]);
}
//# sourceMappingURL=usePreventRemove.js.map
`;

if (!fs.existsSync(targetFile)) {
  fs.writeFileSync(targetFile, content, 'utf8');
  console.log('✅ usePreventRemove.js patch applied successfully.');
} else {
  console.log('ℹ️  usePreventRemove.js already exists, no patch needed.');
}
