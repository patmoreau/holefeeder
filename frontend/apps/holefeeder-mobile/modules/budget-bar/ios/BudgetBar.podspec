Pod::Spec.new do |s|
  s.name           = 'BudgetBar'
  s.version        = '1.0.0'
  s.summary        = 'Budget progress bar with a period marker'
  s.description    = 'Bar showing the used share of a budget, with a marker for the share of the period that has passed'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
