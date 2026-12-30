import { Hero, Prologue } from '../components/Hero'
import { Dive } from '../components/Dive'
import { Tour } from '../components/Tour'
import { DiningScene, Quiet } from '../components/Dining'
import { SlatBand } from '../components/Slat'
import { Weft } from '../components/Weft'

export default function Home() {
  return (
    <>
      <Hero />
      <Prologue />
      <Dive />
      <Tour />
      <SlatBand from="#211b17" to="#ebe3d6" />
      <DiningScene />
      <Quiet />
      <SlatBand from="#211b17" to="#ebe3d6" />
      <Weft />
    </>
  )
}
