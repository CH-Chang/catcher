export const FlapText = ({ children }: { children: string }) => (
  <span aria-hidden className="inline-flex font-figure font-bold">
    {[...children].map((character, index) => (
      <span key={`${children.length - index}${character}`} className={/\d/.test(character) ? 'flap' : 'px-[0.08em]'}>
        {character}
      </span>
    ))}
  </span>
);
