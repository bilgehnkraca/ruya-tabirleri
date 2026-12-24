const fs = require('fs');
const path = require('path');
const { withProjectBuildGradle, withDangerousMod } = require('@expo/config-plugins');

const SNIPPET = `
// Allow Kotlin 2.1.x compiler to read play-services-ads 25.4.0 (Kotlin 2.3 metadata)
subprojects {
  tasks.withType(org.jetbrains.kotlin.gradle.tasks.KotlinCompile).configureEach {
    compilerOptions {
      freeCompilerArgs.add("-Xskip-metadata-version-check")
    }
  }
}
`;

function patchTrackPlayerMusicModule(src) {
  let out = src;
  let count = 0;

  const r1 = /callback\.resolve\(Arguments\.fromBundle\(musicService\.tracks\[index\]\.originalItem\)\)/;
  if (r1.test(out)) {
    out = out.replace(
      r1,
      'callback.resolve(musicService.tracks[index].originalItem?.let { Arguments.fromBundle(it) })'
    );
    count += 1;
  }

  const r2 = /else\s+Arguments\.fromBundle\(\s*musicService\.tracks\[musicService\.getCurrentTrackIndex\(\)\]\.originalItem\s*\)/;
  if (r2.test(out)) {
    out = out.replace(
      r2,
      'else musicService.tracks[musicService.getCurrentTrackIndex()].originalItem?.let { Arguments.fromBundle(it) }'
    );
    count += 1;
  }

  return { out, count };
}

function withKotlinMetadataSkip(config) {
  config = withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy' && !cfg.modResults.contents.includes('-Xskip-metadata-version-check')) {
      cfg.modResults.contents += `\n${SNIPPET}`;
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const musicModulePath = path.join(
        cfg.modRequest.projectRoot,
        'node_modules/react-native-track-player/android/src/main/java/com/doublesymmetry/trackplayer/module/MusicModule.kt'
      );
      if (fs.existsSync(musicModulePath)) {
        const original = fs.readFileSync(musicModulePath, 'utf8');
        const { out, count } = patchTrackPlayerMusicModule(original);
        if (count > 0) {
          fs.writeFileSync(musicModulePath, out, 'utf8');
          console.log(`[withKotlinMetadataSkip] Patched MusicModule.kt (${count}/2 replacements).`);
        } else if (!original.includes('originalItem?.let { Arguments.fromBundle(it) }')) {
          console.warn('[withKotlinMetadataSkip] WARNING: Expected MusicModule.kt patterns not found!');
        }
      }
      return cfg;
    },
  ]);

  return config;
}

module.exports = withKotlinMetadataSkip;
module.exports.patchTrackPlayerMusicModule = patchTrackPlayerMusicModule;
