import { useNavigate } from 'react-router-dom';
import { COMPARISON, PLANS, type PlanId } from '../data/plans';
import { GENRES, type PastPick } from '../data/books';
import { useDemo, useMember } from '../state/demo';
import { useUi } from '../state/ui';
import { Btn, Check, Glass } from './ui';

/** Plan cards. Selecting stores the plan; members are routed to Change plan instead. */
export function PlanCards({ showSelected = false, onSelected }: { showSelected?: boolean; onSelected?: (id: PlanId) => void }) {
  const { state, selectPlan } = useDemo();
  const member = useMember();
  const navigate = useNavigate();
  const { toast } = useUi();
  const selected = state.draft.plan;

  const choose = (id: PlanId) => {
    if (member) {
      // Active members change plan; cancelled members resume with the plan they picked.
      navigate(`/account?change=${id}`);
      return;
    }
    selectPlan(id);
    if (onSelected) onSelected(id);
    else {
      toast(`${PLANS.find((p) => p.id === id)!.name} selected. Check your total below.`);
      navigate('/plans#estimate');
    }
  };

  return (
    <div className="grid-3 plan-grid">
      {PLANS.map((p) => {
        const isSel = showSelected && selected === p.id && !member;
        const isCurrent = member?.status === 'active' && member.plan === p.id;
        return (
          <div key={p.id} className="plan-card-wrap">
          {isCurrent && <span className="plan-badge">Your plan</span>}
          <Glass className={`plan-card${isSel || isCurrent ? ' plan-card--selected' : ''}`}>
            <div className="stack gap-12">
              <h3 className="h3">{p.name}</h3>
              <p className="price">${p.price} CAD/month</p>
              <p className="small muted">{p.blurb}</p>
            </div>
            <ul className="plan-card__features">
              {p.features.map((f) => <li key={f}>{f}</li>)}
            </ul>
            {isCurrent ? (
              <Btn variant="secondary" block to="/account">Manage your plan</Btn>
            ) : (
              <Btn block onClick={() => choose(p.id)} ariaLabel={isSel ? undefined : `${member?.status === 'active' ? 'Switch to this plan' : member ? 'Resume with this plan' : 'Select this plan'}: ${p.name}`}>
                {isSel ? `Selected - ${p.name}` : member?.status === 'active' ? 'Switch to this plan' : member ? 'Resume with this plan' : 'Select this plan'}
              </Btn>
            )}
          </Glass>
          </div>
        );
      })}
    </div>
  );
}

export function ComparisonTable() {
  return (
    <Glass lights="pink-cyan" soft pad="none" className="compare">
      <table>
        <caption className="sr-only">What each plan includes</caption>
        <thead>
          <tr>
            <th scope="col">In every box</th>
            <th scope="col">Book Only</th>
            <th scope="col">Book + Audio + Art</th>
            <th scope="col">Deluxe</th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {row.values.map((v, i) => (
                <td key={i} className={row.included ? (row.included[i] ? 'yes' : 'no') : ''}>
                  {row.included && <Check on={row.included[i]} />}
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Phones: the same comparison, one plan at a time, so no column hides off-screen. */}
      <div className="compare-stack">
        {COMPARE_PLANS.map((name, i) => (
          <section key={name} className="compare-plan" aria-label={name}>
            <h3 className="compare-plan__name">{name}</h3>
            <ul>
              {COMPARISON.map((row) => (
                <li key={row.label} className={row.included ? (row.included[i] ? 'yes' : 'no') : ''}>
                  <span className="compare-plan__label">{row.included && <Check on={row.included[i]} />}{row.label}</span>
                  <span className="compare-plan__value">{row.values[i]}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Glass>
  );
}

const COMPARE_PLANS = ['Book Only', 'Book + Audio + Art', 'Deluxe'];

const MILESTONE_COLORS = ['gold', 'cyan', 'violet', 'pink'] as const;

export function Milestones({ steps, current }: { steps: { title: string; text: string; note: string }[]; current?: number }) {
  // current: undefined → all filled (marketing); number → progress (0-based index of active step)
  return (
    <div className={`milestones${current !== undefined ? ' milestones--progress' : ''}`}>
      <div className="milestones__rail" aria-hidden="true">
        <span className="milestones__line" style={current !== undefined ? { ['--done' as string]: `${(current / 3) * 100}%` } : undefined} />
        {steps.map((_, i) => {
          const state = current === undefined || i <= current ? 'on' : 'off';
          return (
            <span key={i} className={`milestones__num milestones__num--${MILESTONE_COLORS[i]} ${state}`}>{i + 1}</span>
          );
        })}
      </div>
      <ol className="grid-4 milestones__cards">
        {steps.map((s, i) => (
          <li key={s.title} className={`glass glass--pad step-card step-card--${MILESTONE_COLORS[i]}${current !== undefined && i > current ? ' upcoming' : ''}`} aria-current={current === i ? 'step' : undefined}>
            <h3 className="h3">{s.title}</h3>
            <p className="body muted">{s.text}</p>
            <p className={`small c-${MILESTONE_COLORS[i]}`}>{s.note}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GenreCards() {
  return (
    <div className="grid-4 genre-grid">
      {GENRES.map((g) => (
        <article key={g.id} className="genre-card">
          <img src={g.img} alt="" loading="lazy" />
          <h3 className="h3">{g.title}</h3>
          <p className="genre-card__text">{g.text}</p>
        </article>
      ))}
    </div>
  );
}

export function PastPickCard({ b }: { b: PastPick }) {
  return (
    <article className="pick-card">
      <div className="pick-card__art"><img src={b.img} alt="" loading="lazy" /></div>
      <div className="pick-card__body">
        <p className="small c-cyan">{b.month}</p>
        <h3 className="h3">{b.title}</h3>
        <p className="small muted">{b.author}</p>
        <p className="small muted">{b.genres}</p>
      </div>
    </article>
  );
}
