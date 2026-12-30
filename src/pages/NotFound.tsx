import { TextLink } from '../components/Bits'
import { Say } from '../components/Motion'
export default function NotFound() {
  return <div className="page wrap lost"><Say as="h1">There is no door here</Say><p>The page you were looking for does not exist, or has moved to another court.</p><TextLink to="/">Return to the entrance</TextLink></div>
}
