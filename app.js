'use strict';

// Plesk's Node.js Toolkit defaults to app.js as the startup file. Keep this
// tiny root entry point so both the Plesk default and `npm start` launch the
// same application.
require('./server');
