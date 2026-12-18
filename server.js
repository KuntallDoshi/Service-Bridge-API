'use strict';

// Stable IIS/iisnode entry point. Keeping this file at the application root
// avoids handler/rewrite ambiguity when the source code lives in /src.
require('./src/server');
