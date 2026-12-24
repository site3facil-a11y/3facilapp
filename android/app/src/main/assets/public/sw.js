/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "3c9dff1a6d2a949f2716fac05e4d0707"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0164adc13cc92ba0c2c048be01b52676"
  }, {
    "url": "pwa-192x192.png",
    "revision": "61ce2a45ac5a5c6d1c54133d9aee6846"
  }, {
    "url": "index.html",
    "revision": "1d618d1923a24e59b38dd063f20c7eac"
  }, {
    "url": "icon.svg",
    "revision": "ebc90685d173180910b7a88caada6958"
  }, {
    "url": "brand-icon.png",
    "revision": "0164adc13cc92ba0c2c048be01b52676"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8e53f06bda677c17333e57f818e63fc8"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-lqwYGase.js",
    "revision": null
  }, {
    "url": "assets/web-loFLvGfr.js",
    "revision": null
  }, {
    "url": "assets/web-D5g5Oz2O.js",
    "revision": null
  }, {
    "url": "assets/share-2-B4_oEyB_.js",
    "revision": null
  }, {
    "url": "assets/phone-VZTpdg_I.js",
    "revision": null
  }, {
    "url": "assets/index-DErFIYV4.css",
    "revision": null
  }, {
    "url": "assets/index-COcuxjJI.js",
    "revision": null
  }, {
    "url": "assets/imageCompressor-BhwqtC3b.js",
    "revision": null
  }, {
    "url": "assets/globe-Ds1L187J.js",
    "revision": null
  }, {
    "url": "assets/chevron-right-BVXZ4Q5J.js",
    "revision": null
  }, {
    "url": "assets/arrow-right-B_Cz1jsB.js",
    "revision": null
  }, {
    "url": "assets/PaginationBar-qAycC02e.js",
    "revision": null
  }, {
    "url": "assets/MensagensPage-DCa5sS8x.js",
    "revision": null
  }, {
    "url": "assets/LojaPage-BgkItf1V.js",
    "revision": null
  }, {
    "url": "assets/DashboardPage-CZphlj5S.js",
    "revision": null
  }, {
    "url": "assets/CrmPage-DUJxTT05.js",
    "revision": null
  }, {
    "url": "assets/ConfirmModal-CgBu422k.js",
    "revision": null
  }, {
    "url": "assets/AnunciosPage-D7Yj3sW8.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8e53f06bda677c17333e57f818e63fc8"
  }, {
    "url": "brand-icon.png",
    "revision": "0164adc13cc92ba0c2c048be01b52676"
  }, {
    "url": "icon.svg",
    "revision": "ebc90685d173180910b7a88caada6958"
  }, {
    "url": "pwa-192x192.png",
    "revision": "61ce2a45ac5a5c6d1c54133d9aee6846"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0164adc13cc92ba0c2c048be01b52676"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "3c9dff1a6d2a949f2716fac05e4d0707"
  }, {
    "url": "manifest.webmanifest",
    "revision": "977d774fe884952fa0c247010c24e70b"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
