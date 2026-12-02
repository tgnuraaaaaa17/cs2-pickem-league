import { useEffect, useState } from 'react'
import { updateProfile } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFavorites, type FavoriteTeam } from '../hooks/useFavorites'
import { usePredictions } from '../hooks/usePredictions'
import { auth, db } from '../services/firebase'
import { getProfile } from '../services/firestoreService'
import { getMatches } from '../services/matchesService'
import type { Match } from '../types/domain'

function ProfilePage() {
 const {user}=useAuth();const {favorites,loading:loadingFavorites,error:favoriteError,toggle}=useFavorites(user?.uid);const {predictions,loading:loadingPicks}=usePredictions(user?.uid);const [name,setName]=useState(user?.displayName||'');const [matches,setMatches]=useState<Match[]>([]);const [message,setMessage]=useState('');const [createdAt,setCreatedAt]=useState('')
 useEffect(()=>{if(!user)return;getProfile(user.uid).then(p=>{if(p?.createdAt)setCreatedAt(String(p.createdAt))}).catch(e=>setMessage(e.message));getMatches({search:'',status:'upcoming',tournament:'',team:'',bestOf:'',from:'',to:'',region:'',sort:'begin_at',page:1,pageSize:50}).then(p=>setMatches(p.matches)).catch(()=>{})},[user])
 async function save(e:React.FormEvent){e.preventDefault();if(!user||!auth)return;setMessage('');try{await updateProfile(user,{displayName:name.trim()});if(db){await setDoc(doc(db,'users',user.uid),{displayName:name.trim()},{merge:true});await setDoc(doc(db,'leaderboard',user.uid),{displayName:name.trim()},{merge:true})}setMessage('Profile updated.')}catch(e){setMessage(e instanceof Error?e.message:'Could not update profile.')}}
 const options=Array.from(new Map(matches.flatMap(m=>[m.teamA,m.teamB]).filter(t=>t.id).map(t=>[t.id!,{id:t.id!,name:t.name,slug:t.slug,imageUrl:t.imageUrl} satisfies FavoriteTeam])).values())
 return <section className="placeholder-page"><span className="eyebrow">MEMBER AREA · PROFILE</span><h1>Your profile.</h1><p>Manage your public name and favorite teams. Favorite teams are visible only to your account.</p><form className="auth-form profile-form" onSubmit={save}><label>Email<input value={user?.email||''} readOnly /></label><label>Display name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={30} /></label><button className="button button-dark">Save profile ↗</button></form>{createdAt&&<p>Member since {new Date(createdAt).toLocaleDateString()}</p>}{message&&<p className="form-message" role="status">{message}</p>}<h2>Favorite teams</h2>{favoriteError&&<p className="form-message form-error" role="alert">{favoriteError}</p>}<div className="favorite-grid">{favorites.map(team=><button className="favorite-team selected" key={team.id} onClick={()=>void toggle(team)}>{team.name}<span>★ · remove</span></button>)}{loadingFavorites&&<p>Loading favorite teams…</p>}{!favorites.length&&!loadingFavorites&&<p>No favorite teams saved yet.</p>}</div><h2>Add a favorite</h2>{options.length?<div className="favorite-grid">{options.filter(team=>!favorites.some(f=>f.id===team.id)).map(team=><button className="favorite-team" key={team.id} onClick={()=>void toggle(team)}>{team.name}<span>☆ · add</span></button>)}</div>:<p>Connect PandaScore to browse teams from upcoming matches.</p>}<h2>Recent activity</h2>{loadingPicks?<p>Loading predictions…</p>:predictions.length?<div className="pick-list">{predictions.slice(0,3).map(p=><article className="pick-row" key={p.id}><div><span className="eyebrow">{p.status.toUpperCase()} · {p.pointsAwarded} PTS</span><h2>{p.matchName}</h2><p>{p.teamA.name} {p.predictedScoreA}:{p.predictedScoreB} {p.teamB.name}</p></div><Link to={`/matches/${p.matchId}`}>Details ↗</Link></article>)}</div>:<p>No picks yet. <Link to="/matches">Choose a match ↗</Link></p>}<p><Link to="/my-picks">Manage my predictions ↗</Link></p></section>
}
export default ProfilePage
