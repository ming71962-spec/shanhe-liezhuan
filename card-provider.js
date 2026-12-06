(function (root) {
  'use strict';

  // Replace the prototype catalog here when the authored roster is ready.
  root.ShanheCardProvider ??= {
    listCards: () => root.Shanhe.createDefaultCardCatalog()
  };
})(globalThis);
