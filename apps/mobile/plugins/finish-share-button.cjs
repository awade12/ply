// Expo makes the share button under a name of its own, so this gives it the app's name, which people look for.
// Expo's widgets come with a file of the same name too, and Xcode can't open a project where two folders share one.
// The build settings already say where the button's own file is, so its folder doesn't have to list it.
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { IOSConfig, withFinalizedMod } = require('expo/config-plugins')

const folderName = 'expo-sharing-extension'
const madeName = /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/

function nameButton(path, name) {
  const info = readFileSync(path, 'utf8')
  if (!madeName.test(info)) throw new Error('The share button has no name to change')
  writeFileSync(path, info.replace(madeName, `$1${name}`))
}

function shareNoFiles(projectRoot) {
  const project = IOSConfig.XcodeUtils.getPbxproj(projectRoot)
  const folder = project.pbxGroupByName(folderName)
  if (!folder) throw new Error('The share button has no folder in the Xcode project')
  folder.children = folder.children.filter(({ comment }) => comment !== 'Info.plist')
  writeFileSync(project.filepath, project.writeSync())
}

module.exports = (config) =>
  withFinalizedMod(config, [
    'ios',
    (finished) => {
      const { platformProjectRoot, projectRoot } = finished.modRequest
      nameButton(join(platformProjectRoot, folderName, 'Info.plist'), finished.name)
      shareNoFiles(projectRoot)
      return finished
    },
  ])
