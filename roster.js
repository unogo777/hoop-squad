// The jersey slot is the player's identity in a save. The first three
// White players also play the half-court drills.
window.hoopRoster=(()=>{
  const white=['Nate','Lucas','Sarah','Olivia','Nico'];
  // Character art and its jersey travel together. Saved games use the
  // roster position, so Lucas and Sarah keep their own progress.
  const whiteKits=[0,2,1,5,6];
  const red=['Sam','Ivy','Jay','Mia','Noah'];
  const names=n=>white.slice(0,n).concat(red.slice(0,n));

  // Older games store finished sentences as well as player names, including
  // pass instructions and multiple-choice labels. Keep substitute names.
  const previous=['Kai','Maya','Leo','Zoe','Ben'];
  const replacements=new Map(previous.map((name,i)=>[name,white[i]]));
  const pattern=new RegExp('\\b('+previous.join('|')+')\\b','g');
  function restore(state){
    for(const key of Object.keys(state)){
      const value=state[key];
      if(typeof value==='string')state[key]=value.replace(pattern,name=>replacements.get(name));
      else if(value&&typeof value==='object')restore(value);
    }
  }
  return {white,whiteKits,names,restore};
})();
if(typeof module!=='undefined')module.exports=window.hoopRoster;
