# Pelota FC · liga no projeto do Xcode o GoogleService-Info.plist e o App.entitlements (roda na montagem do iPhone).
require 'xcodeproj'
p = Xcodeproj::Project.open(File.join(__dir__, 'ios', 'App', 'App.xcodeproj'))
t = p.targets.find { |x| x.name == 'App' }
g = p.main_group.find_subpath('App', false)
if File.exist?(File.join(__dir__, 'ios', 'App', 'App', 'GoogleService-Info.plist'))
  ref = g.files.find { |f| f.path == 'GoogleService-Info.plist' } || g.new_reference('GoogleService-Info.plist')
  t.resources_build_phase.add_file_reference(ref, true)
end
g.files.find { |f| f.path == 'App.entitlements' } || g.new_reference('App.entitlements')
t.build_configurations.each do |c|
  s = c.build_settings
  s['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
  s['DEVELOPMENT_TEAM'] = 'B3Y5PUTGW8'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'br.com.pelotafc.app'
  s['TARGETED_DEVICE_FAMILY'] = '1' # só iPhone (sem iPad: não precisa de telas de iPad na loja)
end
p.save
puts 'ok: projeto do Xcode ligado'
