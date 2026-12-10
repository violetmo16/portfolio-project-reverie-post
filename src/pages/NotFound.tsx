import { Btn } from '../components/ui';
import { useMember } from '../state/demo';

export default function NotFound() {
  const member = useMember();
  return (
    <main className="page">
      <section className="not-found">
        <img className="not-found__img" src="/assets/not-found.webp" alt="" />
        <div className="not-found__fade" />
        <div className="hero-panel not-found__panel reveal">
          <h1 className="h1">This path leads off the map</h1>
          <p className="body-l">The page you’re looking for doesn’t exist or has moved. Let’s get you back on the trail.</p>
          <div className="row gap-16 not-found__actions">
            <Btn to="/">Back to home</Btn>
            {member ? <Btn variant="secondary" to="/account">My Subscription</Btn> : <Btn variant="secondary" to="/plans">See plans</Btn>}
          </div>
          <p className="small">Or try <Btn variant="tertiary" small to="/books">Our Books</Btn> <Btn variant="tertiary" small to="/faq">FAQ</Btn> <Btn variant="tertiary" small to="/contact">Contact</Btn></p>
        </div>
      </section>
    </main>
  );
}
