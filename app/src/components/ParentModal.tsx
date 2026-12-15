import { LABELS, Settings } from '../core/settings'
import { sound } from '../core/sound'

type P = { s: Settings; set: (p: Partial<Settings>) => void; onClose: () => void; onRetryCam: () => void; cam: string }

function Seg<K extends string>({ label, value, opts, onPick }: { label: string; value: K; opts: Record<K, string>; onPick: (k: K) => void }) {
  return (
    <div className="row">
      <div className="rl">{label}</div>
      <div className="seg">
        {(Object.keys(opts) as K[]).map((k) => (
          <button key={k} className={k === value ? 'on' : ''} onClick={() => { sound.select(); onPick(k) }}>{opts[k]}</button>
        ))}
      </div>
    </div>
  )
}

export function ParentModal({ s, set, onClose, onRetryCam, cam }: P) {
  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mh">
          <div className="mt">⚙️ 부모 설정</div>
          <button className="mclose" onClick={onClose}>닫기</button>
        </div>
        <div className="mbody">
          <Seg label="① 학습 주제" value={s.topic} opts={LABELS.topic} onPick={(topic) => set({ topic })} />
          <Seg label="② 난이도" value={s.difficulty} opts={LABELS.difficulty} onPick={(difficulty) => set({ difficulty })} />
          <Seg label="③ 모션 감도" value={s.sensitivity} opts={LABELS.sensitivity} onPick={(sensitivity) => set({ sensitivity })} />
          <Seg label="④ 제한 시간" value={s.timer ? 'on' : 'off'} opts={{ on: '사용', off: '안 씀' }} onPick={(v) => set({ timer: v === 'on' })} />
          <div className="row">
            <div className="rl">⑤ 효과음 볼륨</div>
            <div className="vol">
              <span>🔈</span>
              <input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => set({ volume: +e.target.value })} onPointerUp={() => sound.correct()} />
              <span>🔊</span>
              <b>{Math.round(s.volume * 100)}%</b>
            </div>
          </div>
          <Seg label="카메라 화면" value={s.camView} opts={LABELS.camView} onPick={(camView) => set({ camView })} />
          <div className="mfoot">
            <div className="tip">
              💡 감도가 너무 예민하면(가만히 있어도 눌림) <b>둔감</b>, 잘 안 눌리면 <b>민감</b>으로 바꿔 보세요. 아이는 화면에서 1.5~2m 떨어져 서는 게 좋아요.
            </div>
            <div className="mlinks">
              {cam !== 'on' && <button className="mlink" onClick={onRetryCam}>📷 카메라 다시 켜기</button>}
              <a className="mlink" href="./classic/">🕹️ 예전 버전(게임 20종)</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
