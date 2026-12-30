import { SlatBand } from '../components/Slat'
import { Photo } from '../components/Img'
import { Elevation, TextLink } from '../components/Bits'
import { PageHero } from '../components/PageHero'
import { Say } from '../components/Motion'

export default function About() {
  return (
    <div className="page about">
      <PageHero name="balcony" title="A house that was always meant to be crossed slowly" />
      <section className="about-story wrap" aria-labelledby="story-t">
        <Photo name="stair" ratio={0.72} sizes="(max-width: 900px) 80vw, 38vw" eager />
        <div>
          <Say id="story-t">The story</Say>
          <p className="lede">In our telling, the house began as a merchant's gift to a daughter who disliked the city.</p>
          <p>It grew one court at a time over ninety years, each generation adding a wing and arguing about the last one. Then it stood empty for forty.</p>
          <p>The work of bringing it back took six years. We repaired what was sound, removed what had been added in haste, and built new only where the plan asked for it.</p>
          <p className="note">Maison Varelle is a fictional hotel. Its history is invented; the building traditions it draws on are not.</p>
        </div>
      </section>
      <section className="about-arch" aria-labelledby="arch-t">
        <div className="wrap">
          <Elevation />
          <Say id="arch-t">Architecture as climate</Say>
          <div className="about-three">
            <div><h3>The court</h3><p>Open to the sky, closed to the wind. Night air settles here and keeps the ground floor cool past noon.</p></div>
            <div><h3>The screen</h3><p>A jali breaks the light into pieces and speeds the breeze through it. It also lets you look out without being seen.</p></div>
            <div><h3>The threshold</h3><p>No important room opens straight onto another. There is always a step, an arch, a moment of shade in between.</p></div>
          </div>
        </div>
      </section>
      <section className="about-craft wrap" aria-labelledby="craft-t">
        <Photo className="ac-a" name="balcony" ratio={1.5} sizes="(max-width: 900px) 100vw, 56vw" />
        <Photo className="ac-b" name="carving" ratio={0.74} sizes="(max-width: 900px) 50vw, 26vw" />
        <div>
          <Say id="craft-t">Made by people we can name</Say>
          <p>Stone carvers from one family, lime plasterers from another. The cloth is block-printed nearby and the mirror work was relaid by hand, piece by piece, over two winters.</p>
          <p>We asked for fewer things, made better, and for the marks of the tool to be left in.</p>
          <TextLink to="/experiences#local">Spend a morning in the workshops</TextLink>
        </div>
      </section>
      <SlatBand from="#f5f0e8" to="#211b17" />
      <section className="about-host" aria-labelledby="host-t">
        <div className="wrap">
          <Say id="host-t">Hospitality, quietly</Say>
          <Say as="p" className="statement is-static">Good service is mostly noticing. The lamp moved closer to your book. The second cup poured before the first is cold. Nobody asking how everything is.</Say>
          <TextLink to="/walk">Walk the house</TextLink>
        </div>
      </section>
    </div>
  )
}
