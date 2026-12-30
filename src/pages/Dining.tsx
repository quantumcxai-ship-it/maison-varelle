import { SlatBand } from '../components/Slat'
import { venues } from '../data/content'
import { Photo } from '../components/Img'
import { Tabs, TextLink } from '../components/Bits'
import { PageHero } from '../components/PageHero'
import { Say } from '../components/Motion'

export default function Dining() {
  return (
    <div className="page">
      <PageHero name="court-tables" title="Three tables, one kitchen garden" text="What grows here decides what is cooked here. The menus below are samples, and change with the week." />
      {venues.map((v, i) => (
        <section key={v.id} id={v.id} className={`venue wrap ${i % 2 ? 'is-flip' : ''}`} aria-labelledby={`${v.id}-t`}>
          <Photo className="venue-main" name={v.image} ratio={1.4} sizes="(max-width: 900px) 100vw, 60vw" eager={i === 0} />
          <div className="venue-copy"><Say id={`${v.id}-t`}>{v.name}</Say><p className="aside">{v.kind}</p><p>{v.body}</p><p className="venue-hours">{v.hours}</p></div>
          <Photo className="venue-detail" name={v.detail} ratio={1.1} sizes="(max-width: 900px) 50vw, 24vw" />
        </section>
      ))}
      <SlatBand from="#f5f0e8" to="#211b17" />
      <section className="menus" aria-labelledby="menus-t">
        <div className="wrap">
          <Say id="menus-t">Sample menus</Say>
          <Tabs label="Choose a menu" tabs={venues.map((v) => ({
            id: v.id, label: v.name, panel: (
              <div className="menu">
                <Say as="h3">{v.menuTitle}</Say>
                {v.menu.map((c) => (
                  <div key={c.course} className="course"><h4>{c.course}</h4>
                    <ul>{c.dishes.map((d) => <li key={d.name}><span>{d.name}</span><em>{d.note}</em></li>)}</ul></div>
                ))}
              </div>
            ),
          }))} />
          <TextLink to="/enquire">Ask about a private dinner</TextLink>
        </div>
      </section>
    </div>
  )
}
