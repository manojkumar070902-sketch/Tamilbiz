import { Check, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, type WorkspaceState } from '../types';

interface SubscriptionViewProps {
  workspace: WorkspaceState;
}

export default function SubscriptionView({ workspace }: SubscriptionViewProps) {
  const { subscription, credits, plans, profile, user } = workspace;

  const adPct = Math.min(100, Math.round((credits.adsUsed / Math.max(1, credits.adsLimit)) * 100));
  const posterPct = Math.min(
    100,
    Math.round((credits.postersUsed / Math.max(1, credits.postersLimit)) * 100),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Subscription &amp; Usage Credits
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track your monthly AI advertisement and poster download allowance.
        </p>
      </div>

      {/* Live Usage Summary */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              AI Advertisement Generations
            </span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {credits.adsUsed} used / {credits.adsLimit} limit
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-violet-600 transition-all" style={{ width: `${adPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {credits.adsRemaining} generations remaining
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-semibold text-slate-900 dark:text-white">
              Poster Downloads
            </span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {credits.postersUsed} used / {credits.postersLimit} limit
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-slate-900 dark:bg-violet-400 transition-all" style={{ width: `${posterPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {credits.postersRemaining} downloads remaining
          </p>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrent = plan.code === subscription.planCode;
          const requestMessage = `Hi TamilBiz Admin, I would like to activate the ${plan.name} (₹${plan.priceInr}/month) for ${profile?.businessName || user.email} (${user.email}).`;
          return (
            <div
              key={plan.code}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                isCurrent
                  ? 'border-violet-600 bg-violet-50/40 dark:bg-violet-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-950 dark:text-white">{plan.name}</p>
                  {isCurrent && (
                    <span className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                      Current Plan
                    </span>
                  )}
                </div>
                <p className="mt-3 text-3xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
                  ₹{plan.priceInr}
                  <span className="text-sm font-sans font-normal text-slate-500 dark:text-slate-400">
                    {plan.priceInr === 0 ? ' free' : '/month'}
                  </span>
                </p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{plan.description}</p>

                <ul className="mt-5 pt-5 border-t border-slate-200/70 dark:border-slate-800 space-y-2.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-violet-700 dark:text-violet-400 mt-0.5 shrink-0" />
                      <span className="text-slate-700 dark:text-slate-300">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                {isCurrent ? (
                  <p className="text-center py-2.5 text-xs font-semibold text-violet-800 dark:text-violet-300">
                    Active in your workspace
                  </p>
                ) : (
                  <a
                    href={buildWhatsAppUrl('', requestMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-950 dark:bg-violet-600 hover:bg-slate-800 dark:hover:bg-violet-500 text-white transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Request Manual Activation</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        During the MVP stage, plan upgrades are activated manually by the TamilBiz administrator in the Admin Dashboard. Online payment gateway billing will be added after validation.
      </p>
    </div>
  );
}
