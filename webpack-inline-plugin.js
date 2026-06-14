const fs = require('fs');
const path = require('path');

class InlineUiJsPlugin {
  apply(compiler) {
    compiler.hooks.afterEmit.tapAsync('InlineUiJsPlugin', (compilation, callback) => {
      const dist = compilation.outputOptions.path;
      const htmlPath = path.join(dist, 'ui.html');
      const jsPath = path.join(dist, 'ui.js');
      if (!fs.existsSync(htmlPath) || !fs.existsSync(jsPath)) {
        callback();
        return;
      }
      let html = fs.readFileSync(htmlPath, 'utf8');
      const js = fs.readFileSync(jsPath, 'utf8');
      const escaped = js
        .replace(/<\/script>/gi, '<\\/script>')
        .replace(/<!--/g, '<\\!--');
      html = html.replace(
        /<script[\s\S]*?src="ui\.js"[\s\S]*?<\/script>/i,
        `<script>${escaped}</script>`,
      );
      fs.writeFileSync(htmlPath, html, 'utf8');
      try { fs.unlinkSync(jsPath); } catch (_) {}
      callback();
    });
  }
}

module.exports = InlineUiJsPlugin;
