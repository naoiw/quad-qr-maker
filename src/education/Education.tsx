import { useState } from "react";
import SiteLayout from "../components/SiteLayout";
import { CORNERS } from "../lib/quad";
import { complexity, VERSION_COSTS } from "./complexity";

const topics = [
  ["orientation", "01 回転と構造"], ["payload", "02 データと終端"], ["correction", "03 誤り訂正"],
  ["equations", "04 連立方程式"], ["complexity", "05 計算量"], ["verification", "06 検証・参考資料"],
] as const;
const fmt = (n: number) => n.toLocaleString("ja-JP");
const relative = (n: number) => (n / complexity(10).xor).toFixed(2);
const points = [[0,0],[14,0],[0,14],[14,14]] as const;

function OrientationDemo() {
  const [corner, setCorner] = useState(3);
  return <div className="edu-demo">
    <figure className="edu-figure">
      <svg className="edu-matrix" viewBox="-2 -2 25 25" role="img" aria-label={CORNERS[corner] + "を白く隠した模式図"}>
        <rect x="-2" y="-2" width="25" height="25" fill="#fff" />
        <rect x="0" y="0" width="21" height="21" fill="#e2e8f0" />
        {points.map(([x,y], i) => <g key={i}>
          {i === corner ? <rect x={x} y={y} width="7" height="7" fill="#fff" stroke="#64748b" strokeWidth=".2" strokeDasharray=".7 .4" /> : <>
            <rect x={x} y={y} width="7" height="7" fill="#17212b" /><rect x={x+1} y={y+1} width="5" height="5" fill="#fff" /><rect x={x+2} y={y+2} width="3" height="3" fill="#17212b" />
          </>}
        </g>)}
        <g transform={`rotate(${[180,270,90,0][corner]} 10.5 10.5)`}>
          <circle cx="10.5" cy="10.5" r="3.1" fill="#2563eb" />
          <path d="M10.5 12.4V8.6 M9 10.1L10.5 8.6L12 10.1" stroke="#fff" strokeWidth=".55" fill="none" />
        </g>
      </svg>
      <figcaption className="edu-caption">位置検出の模式図（読み取れるQRではありません）</figcaption>
    </figure>
    <div>
      <div className="edu-options" aria-label="隠す角">{CORNERS.map((label,i) => <button key={label} aria-pressed={corner===i} onClick={()=>setCorner(i)}>{label}</button>)}</div>
      <p>隠す角：<strong>{CORNERS[corner]}</strong> ／ 読み取り結果の例：<strong>{["A","B","C","D"][corner]}</strong></p>
      <p>矢印はリーダーが認識する上方向。右下が欠けるように座標を回転し、残る3つの位置検出パターンを通常のQRの左上・右上・左下として扱います。4方向のビット読み取り順序は異なります。</p>
    </div>
  </div>;
}

function EliminationDemo() {
  const [step,setStep] = useState(0);
  const [free,setFree] = useState(0);
  const rows = [
    [[1,1,0,1],[0,1,1,0],[1,0,1,1]],
    [[1,1,0,1],[0,1,1,0],[0,1,1,0]],
    [[1,1,0,1],[0,1,1,0],[0,0,0,0]],
    [[1,0,1,1],[0,1,1,0],[0,0,0,0]],
  ];
  const notes = ["元の連立方程式", "第3行 ← 第3行 XOR 第1行", "第3行 ← 第3行 XOR 第2行（従属行）", "第1行 ← 第1行 XOR 第2行（自由変数 x₃ が残る）"];
  return <div className="edu-example">
    <p className="edu-kicker">INTERACTIVE / GAUSSIAN ELIMINATION</p>
    <div className="edu-table-wrap"><table className="edu-table edu-matrix-table"><caption>GF(2) の拡大係数行列：{step+1}/4</caption><thead><tr>{["x₁","x₂","x₃","右辺"].map(x=><th scope="col" key={x}>{x}</th>)}</tr></thead><tbody>{rows[step].map((row,i)=><tr key={i}>{row.map((x,j)=><td key={j} data-bit={x}>{x}</td>)}</tr>)}</tbody></table></div>
    <p aria-live="polite">{notes[step]}</p>
    <div className="edu-options"><button disabled={step===0} onClick={()=>setStep(step-1)}>前へ</button><button disabled={step===3} onClick={()=>setStep(step+1)}>次へ</button></div>
    {step===3 && <div><p>x₁ = 1 ⊕ x₃、x₂ = x₃。自由変数 x₃ の値を選択：</p><div className="edu-options">{[0,1].map(x=><button key={x} aria-pressed={free===x} onClick={()=>setFree(x)}>{x}</button>)}</div><p aria-live="polite">解 (x₁, x₂, x₃) = ({1^free}, {free}, {free})</p></div>}
  </div>;
}

function CostTable() {
  const [all,setAll] = useState(false);
  const data = VERSION_COSTS.filter(row => all || row.supported);
  return <>
    <div className="edu-options"><button aria-pressed={!all} onClick={()=>setAll(false)}>現行 Version 5〜10</button><button aria-pressed={all} onClick={()=>setAll(true)}>全 Version 1〜40</button></div>
    <div className="edu-table-wrap" tabIndex={0} role="region" aria-label="Version別計算量（横スクロール可能）">
      <table className="edu-table edu-cost"><caption>レベルL・1回の求解。固定値を除く前の保守的な上限</caption><thead><tr>{["Version","一辺 s","ブロック B","ECC e/ブロック","訂正 t/ブロック","方程式 M","未知数 N上限","行幅 W (32bit)","XOR上限","V10比","行メモリ (MiB)"].map(x=><th scope="col" key={x}>{x}</th>)}</tr></thead>
      <tbody>{data.map(r=><tr key={r.version}><th scope="row">V{r.version}<small>{r.supported?"対応済":"参考"}</small></th><td>{r.side}</td><td>{r.blocks}</td><td>{r.ecc}</td><td>{r.correction}</td><td>{fmt(r.equations)}</td><td>{fmt(r.variables)}</td><td>{fmt(r.width)}</td><td>{fmt(r.xor)}</td><td>{relative(r.xor)}倍</td><td>{(r.bytes/1048576).toFixed(2)}</td></tr>)}</tbody></table>
    </div>
    <h3>計算規模の比較（V10比・対数目盛）</h3>
    <div className="edu-bars">{[5,10,14,20,30,40].map(v=>{const r=complexity(v);return <div className="edu-bar" key={v}><span>V{v}{r.supported?"":" *"}</span><div className="edu-track"><span style={{width: ((Math.log10(r.xor)-7)/(Math.log10(complexity(40).xor)-7)*100)+"%"}} /></div><strong>{relative(r.xor)}倍</strong></div>})}</div>
    <p className="edu-caption">* 未対応Versionの理論試算。棒の左端は10⁷回、右端はV40のXOR上限。時間や実際の演算回数ではありません。</p>
  </>;
}

export default function Education() {
  return <SiteLayout current="education">
    <main className="main-content education-main">
      <section className="edu-hero"><p className="edu-kicker">EDUCATION / QUAD QR CODE</p><h1>1枚のQRに4つのテキストを埋め込む仕組み</h1><p>4隅の位置検出パターン、Reed–Solomon符号、有限体上の連立方程式。現在のQuad QR Makerが行う計算を、QRの構造から計算量まで順に解説します。</p><nav className="edu-toc" aria-label="学習目次">{topics.map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}</nav></section>
      <section className="edu-section" id="orientation"><p className="edu-kicker">01 / ORIENTATION</p><h2>隠す角によって読み取り方向を変える</h2><p>通常のQRは3隅の位置検出パターンで向きを確定します。4隅QRでは1つを白く覆うと、残る3つがリーダーの基準になります。現行実装は角の8×8セル（分離領域を含む）を白くします。</p><OrientationDemo /><p>各方向で右下から2列ずつ上下にジグザグに走査します。同じ物理セルは異なるビット番号として参照されます。方向 k のビット i が参照するセルを p(k,i)、その白黒値を x とすると、マスク解除後の受信値は次のとおりです。</p><div className="edu-formula">r<sub>k,i</sub> = x<sub>p(k,i)</sub> ⊕ m<sub>k,i</sub></div><p>マスク0は行と列の和が偶数のセルを反転します。固定パターンや覆われたセルは定数として扱います。形式情報やVersion情報は通常のBCH符号で保護されますが、機能パターンの干渉はRS符号だけでは解決できません。</p><p className="edu-code-ref">実装：<code>standardFunctions()</code> / <code>physicalIndex()</code> / <code>dataOrder()</code> / <code>bitAt()</code></p></section>
      <section className="edu-section" id="payload"><p className="edu-kicker">02 / PAYLOAD</p><h2>終端より後の領域を自由変数にする</h2><p>文字列を数字・英数字・UTF-8バイトのいずれか1セグメントで符号化し、モード、文字数、データ、終端子0000を固定します。以下はV5の英数字モードで A を符号化した例です。</p><div className="edu-bits">{[["0010","モード / 4bit"],["000000001","文字数 / 9bit"],["001010","A / 6bit"],["0000","終端 / 4bit"]].map(([bits,label])=><div key={label}><code>{bits}</code><small>{label}</small></div>)}</div><p>V5・Lはデータ108コードワード（864bit）、ECC26コードワードを持ちます。Aの場合、先頭23bitを固定すれば、残り841bitは文字列の解釈に不要です。ただしRS符号にはすべて含まれます。</p><div className="edu-payload"><span>先頭23bit<br/>固定</span><span>終端後841bit<br/>自由領域</span><span>ECC 26語<br/>RS制約</span></div><p className="edu-caption">論理的な配置の模式図（幅は比率を表さない）。実際のセルはブロック間でインターリーブされます。規定のパディングとは異なるため通常規格に準拠するシンボルではありません。</p><p>4つの文字列が長くなるほど共有セルに対する制約が増えます。独立した4入力を扱えますが、任意の組み合わせを必ず格納できるわけではありません。</p><p className="edu-code-ref">実装：<code>encodeMessage()</code> / <code>messagePosition()</code></p></section>
      <section className="edu-section" id="correction"><p className="edu-kicker">03 / REED–SOLOMON</p><h2>誤り訂正で共有セルの矛盾を許容する</h2><p>あるセルの要求が方向Aでは0、方向Bでは1であれば、両方を物理的に配置できません。方向Aのコードワードを誤り訂正対象に指定すれば、同じ受信値1から方向Aでは0へ訂正し、方向Bでは1のままとする余地が生まれます。</p><div className="edu-conflict"><div><small>共有セル</small><strong>1</strong></div><div><small>方向A</small><strong>1 ⊕ 1 = 0</strong><small>訂正を許容</small></div><div><small>方向B</small><strong>1 ⊕ 0 = 1</strong><small>一致を維持</small></div></div><p>RS符号は1bitではなく8bitのコードワード単位で誤りを数えます。1ブロックに e 個のECC語があれば、誤り位置が未知の場合の訂正上限は t = ⌊e/2⌋ 語です。V5・Lは e=26、t=13 です。</p><p>現行の <code>plan()</code> は入力や固定パターンの衝突を調べ、方向・ブロックごとに誤りを許す語を貪欲に選びます。残り予算をECC語に割り当て、選択した語の訂正後8bitを物理セルとは独立な未知数に置き換えます。許容位置以外は受信値と一致させます。実際の誤り数は予算以下です。</p><p>位置の選択はヒューリスティックであり、全組み合わせを探索するわけではありません。予算を使い切れば追加の汚れや画像の歪みに弱くなります。</p><p className="edu-code-ref">実装：<code>plan()</code> / <code>build()</code></p></section>
      <section className="edu-section" id="equations"><p className="edu-kicker">04 / LINEAR SYSTEM</p><h2>GF(256)の制約をGF(2)へ展開する</h2><h3>RSブロックのシンドローム</h3><p>1ブロックの訂正後コードワード列を c₀, …, cₙ₋₁ とすると、次の多項式の評価値がすべて0になることが正しいRS符号の条件です。α=2 は有限体GF(256)の原始元です。</p><div className="edu-formula">C(z) = Σ c<sub>j</sub> z<sup>n−1−j</sup><br/>C(α<sup>q</sup>) = 0　(q = 0, …, e−1)</div><p>GF(256)の加減算はXOR、乗算は既約多項式 z⁸+z⁴+z³+z²+1（0x11D）で剰余を取ります。固定係数 a による乗算はGF(2)上の線形写像です。</p><div className="edu-formula">a · c = ⊕<sub>b=0…7</sub> c<sub>b</sub> · (a · z<sup>b</sup>)</div><p>各 c<sub>b</sub> は0か1。8bitの各出力に対してXORの式を1本作れるため、GF(256)の条件1本をGF(2)の8本に展開できます。4方向・Bブロック・e個の根から M=32Be 本の式を作ります。</p><h3>共有行列を構築して消去する</h3><div className="edu-formula">A u = b　(GF(2))</div><p>u は未固定の物理セルと、許容した誤り語の訂正後ビットを含むベクトルです。入力ビットや機能パターンの固定値を右辺に移して未知数を削減します。4方向で物理セルを共有するため、1回の求解で全方向の条件を満たす候補を作れます。</p><EliminationDemo /><p>0=1 の行が現れればその条件では矛盾。解があれば自由変数に疑似乱数で値を与えて複数候補を生成します。実装は係数をUint32Arrayに詰め、ピボット行を32bit単位でXORします。後退代入ではビット積のパリティで解を求めます。</p><pre className="edu-pre"><code>{"for (let j = w; j < this.width; j++) {\n  row[j] ^= pivot[j];\n}"}</code></pre><p className="edu-code-ref">実装：<code>multiply()</code> / <code>build()</code> / <code>BinarySystem.add()</code> / <code>BinarySystem.solution()</code></p></section>
      <section className="edu-section" id="complexity"><p className="edu-kicker">05 / COMPUTATIONAL COMPLEXITY</p><h2>Versionごとの計算量</h2><p>現行のビット圧縮ガウス消去を対象に、入力に依存しない保守的な上限モデルを算出します。VはVersion、sは一辺、BはレベルLのRSブロック数、eは1ブロックのECC語数です。</p><div className="edu-formula">s = 17 + 4V,　t = ⌊e/2⌋<br/>M = 4 × B × e × 8 = 32Be<br/>N ≤ s² + 4 × B × t × 8 = s² + 32Bt<br/>W = ⌈(N+1)/32⌉,　R ≤ min(M,N)</div><p>Nには固定セルや固定メッセージを除く前の上限を使用します。追加変数は最大32Bt。Wは右辺1bitを含むUint32Arrayの要素数、Rはピボット行数（ランク）です。</p><h3>処理ごとのオーダー</h3><div className="edu-table-wrap"><table className="edu-table"><thead><tr><th>処理</th><th>上限のオーダー</th><th>根拠</th></tr></thead><tbody>
      <tr><th scope="row">配置と符号化</th><td>O(s² + L)</td><td>全セル・入力ビット L を走査</td></tr>
      <tr><th scope="row">誤り位置の選択</th><td>O(L · min(L, 4Bt) + L + C)</td><td>衝突群を走査し、各反復で少なくとも1語を指定。Cは1方向の総コードワード数</td></tr>
      <tr><th scope="row">RS行列構築</th><td>O(eC + MW + N + L)</td><td>有限体8bit・4方向は定数。行配列の確保を含む（消去を除く）</td></tr>
      <tr><th scope="row">前進消去</th><td>O(M(R+1)W)</td><td>各行につき最大R回のピボットXORと行走査</td></tr>
      <tr><th scope="row">後退代入</th><td>O(RW + R log R + N)</td><td>ピボットの並べ替えと各行のパリティ計算</td></tr>
      <tr><th scope="row">ピボット行メモリ</th><td>O(RW)</td><td>32bit行を最大R本保持</td></tr>
      </tbody></table></div>
      <p>表のXOR回数は前進消去の内側ループに対して M×min(M,N)×W、行メモリは min(M,N)×W×4 bytes とした上限です。行の途中からXORすること、実際の固定変数、ランク不足、矛盾による早期終了などは考慮していません。Mapや候補、作業領域、ZXingのメモリも別に必要です。</p><div className="edu-formula">時間モデル：O(M · min(M,N) · ⌈(N+1)/32⌉)<br/>メモリモデル：O(min(M,N) · ⌈(N+1)/32⌉)</div><p>Vを増やしたとき M,N がともに概ねO(V²)で増えるとみなせば、固定32bit幅で時間はO(V⁶)、メモリはO(V⁴)の密行列モデルになります。これは有限のVersion 1〜40に対する規模の見方で、実測の増加率ではありません。</p><CostTable /><h3>探索全体の計算量</h3><p>各Versionにつき訂正予算は最大4種類、衝突計画は各2回で、連立方程式の構築・消去は最大8回。成功した求解ごとに最大6候補を作るため、後退代入と候補生成は最大48回、ZXingの画像読み取りは最大384回（4方向×2縮尺×48候補）です。自動選択では対応Versionを小さい順に探索し、最初に検証が通ったところで終了します。全探索の上限は各Versionの費用の和です。</p><p>画像生成は固定縮尺ならO(s²)ですが、ZXingの内部処理・実行時間はこの消去モデルの対象外です。Versionを大きくするとRSブロック構成も変わるため、生成成功率は単調に増えません。現行はV5〜10のみ対応。V1〜4、V11〜40は標準QRのブロック数を用いた参考試算で、生成可能という意味ではありません。</p></section>
      <section className="edu-section" id="verification"><p className="edu-kicker">06 / VERIFICATION &amp; REFERENCES</p><h2>数式の解と実際の読み取りは別</h2><p>数式を満たしても、リーダーが正しい位置・向き・Versionを検出できるとは限りません。Quad QR Makerは各角を白くした画像を作り、ZXingで5倍・8倍の2縮尺、計8回の読み取りが入力に完全一致した候補だけを表示します。実機・印刷での読み取りは別途確認が必要です。意図しないリンクへの誘導には使用しないでください。</p><p>計算量は現行の <a href="https://github.com/naoiw/quad-qr-maker/blob/main/src/lib/quad.ts">quad.ts</a> と <a href="https://github.com/naoiw/quad-qr-maker/blob/main/src/lib/verify.ts">verify.ts</a> の処理構造を基に算出しています。</p><h3>参考資料</h3><ul><li><a href="https://qiita.com/reipandada/items/17496db6ac5f64a5e61a">4隅QRの参考記事（reipandada / Qiita）</a></li><li><a href="https://www.qrcode.com/about/version.html">QRコードのVersion（デンソーウェーブ）</a></li><li><a href="https://www.qrcode.com/about/error_correction.html">QRコードの誤り訂正</a></li><li><a href="https://github.com/nayuki/QR-Code-generator/blob/master/typescript-javascript/qrcodegen.ts">QR Model 2のRSパラメータ（Nayuki QR Code generator）</a></li><li><a href="https://github.com/Sec-ant/zxing-wasm">ZXing-WASM</a></li></ul><p>QRコードは株式会社デンソーウェーブの登録商標です。</p><a className="edu-back" href={import.meta.env.BASE_URL}>Makerに戻る</a></section>
    </main>
  </SiteLayout>;
}
