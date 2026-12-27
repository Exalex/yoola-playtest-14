(function () {
  var AIGCUtils = window.AIGCUtils = window.AIGCUtils || {};
  // Bridge module: ensures ThemeData always mirrors IndustryData and art slot registry
  if (AIGCUtils.IndustryData) {
    AIGCUtils.ThemeData = AIGCUtils.IndustryData;
  }
})();
