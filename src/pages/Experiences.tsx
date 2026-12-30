import { experiences } from '../data/content'
import { Photo } from '../components/Img'
import { TextLink } from '../components/Bits'
import { PageHero } from '../components/PageHero'
import { Say } from '../components/Motion'

export default function Experiences() {
  return (
    <div className="page">
      <PageHero name="ridge" title="Days with very little in them" text="A few things worth getting up for, and a good many reasons not to." />
      <nav className="jump wrap" aria-label="On this page">{experiences.map((x) => <a key={x.id} href={`#${x.id}`}>{x.title}</a>)}</nav>
      {experiences.map((x, i) => (
        <section key={x.id} id={x.id} className={`exp exp-${i}`} aria-labelledby={`${x.id}-t`}>
          <div className="wrap">
            <Photo className="exp-main" name={x.image} ratio={i === 2 ? 1.7 : 1.5} arch={false} sizes="(max-width: 900px) 100vw, 60vw" eager={i === 0} />
            <div className="exp-copy"><Say id={`${x.id}-t`}>{x.title}</Say><p className="aside">{x.lead}</p><p>{x.body}</p></div>
            <Photo className="exp-detail" arch={x.id === 'local' || x.id === 'wellness'} name={x.detail} ratio={0.78} sizes="(max-width: 900px) 55vw, 24vw" />
            <ul className="exp-items">{x.items.map((it) => <li key={it.name}><strong>{it.name}</strong><span>{it.note}</span><span>{it.when}</span></li>)}</ul>
            <TextLink to={`/enquire?about=${x.id}`}>{x.id === 'celebrations' ? 'Plan a celebration' : 'Ask us to arrange it'}</TextLink>
          </div>
        </section>
      ))}
    </div>
  )
}
