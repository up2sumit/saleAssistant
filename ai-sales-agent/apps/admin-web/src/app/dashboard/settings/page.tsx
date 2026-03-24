'use client';

export default function SettingsPage() {
  return (
    <div className="space-y-5 animate-fade-in">

      {/* Page header */}
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Settings</h2>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
          System configuration and integration status
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

        {/* Profile & Team Navigation */}
        <a href="/dashboard/settings/profile" className="card group hover:border-accent transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold group-hover:text-accent transition-colors" style={{ color: 'var(--color-text-primary)' }}>My Profile</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>Update your account details and password</p>
            </div>
          </div>
        </a>

        <a href="/dashboard/settings/team" className="card group hover:border-accent transition-all duration-300">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold group-hover:text-accent transition-colors" style={{ color: 'var(--color-text-primary)' }}>Team Management</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>Invite and manage admin users and roles</p>
            </div>
          </div>
        </a>

        {/* AI Configuration */}
        <div className="card">
          <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-primary)' }}>AI Engine</h3>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-muted)' }}>Active provider</p>
              <div className="flex items-center gap-2">
                <span className="badge badge-green">Mock (Demo Mode)</span>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Set <code className="font-mono">AI_PROVIDER=openai</code> for real AI</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-muted)' }}>Negotiation mode</p>
              <p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>Enforced logic engine active</p>
            </div>
          </div>
        </div>

        {/* Channel Status */}
        <div className="card">
          <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-primary)' }}>Channel Status</h3>
          <div className="space-y-1" style={{ borderTop: '1px solid var(--color-border)' }}>
            {[
              { icon: '💬', label: 'Messenger', status: 'Simulated' },
              { icon: '📱', label: 'WhatsApp', status: 'Simulated' },
              { icon: '📸', label: 'Instagram', status: 'Simulated' },
            ].map(ch => (
              <div
                key={ch.label}
                className="flex items-center justify-between py-3"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  <span aria-hidden="true">{ch.icon} </span>{ch.label}
                </span>
                <span className="badge badge-yellow">{ch.status}</span>
              </div>
            ))}
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>
            Real Meta API adapters can be enabled via feature flags.
          </p>
        </div>

        {/* Security */}
        <div className="card">
          <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-primary)' }}>Security</h3>
          <div className="space-y-2.5">
            {[
              'httpOnly cookie authentication',
              'Input sanitization (XSS/injection prevention)',
              'Rate limiting on all endpoints',
              'Helmet security headers (CSP, HSTS, X-Frame)',
              'Strict CORS policy',
              'Audit logging on all actions',
              'Backend-enforced pricing rules',
              'Prompt injection prevention',
            ].map(item => (
              <div key={item} className="flex items-start gap-2.5">
                <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-success)' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* System Info */}
        <div className="card">
          <h3 className="text-sm font-semibold mb-5" style={{ color: 'var(--color-text-primary)' }}>System Info</h3>
          <div className="space-y-0">
            {[
              { key: 'Version', value: '1.0.0 (Production)' },
              { key: 'Database', value: 'PostgreSQL / Prisma' },
              { key: 'Runtime', value: 'Express / Node.js' },
              { key: 'Frontend', value: 'Next.js / Tailwind' },
            ].map((row, i, arr) => (
              <div
                key={row.key}
                className="flex justify-between items-center py-3"
                style={{ borderBottom: i < arr.length - 1 ? '1px solid var(--color-border)' : 'none' }}
              >
                <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{row.key}</span>
                <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
