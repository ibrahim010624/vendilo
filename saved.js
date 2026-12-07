async function render() {
  const ids = getSaved();                       // e.g. [4, 17, 203]
  if (ids.length === 0) { grid.hidden = true; empty.hidden = false; return; }

  const res  = await fetch(`/api/businesses?ids=${ids.join(',')}`);
  const list = await res.json();

  grid.innerHTML = list.map(card).join('');
  grid.hidden  = false;
  empty.hidden = true;
}