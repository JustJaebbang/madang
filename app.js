const form = document.querySelector('form[role="search"]');
const input = form.querySelector("input");
const list = document.querySelector("#books");
const message = document.querySelector("#status");
const heading = document.querySelector("#heading");
const count = document.querySelector("#count");
const reset = document.querySelector("#reset");
const won = new Intl.NumberFormat("ko-KR");
let client;
let requestId = 0;
const orders = document.querySelector("#orders");
const orderList = document.querySelector("#order-list");
const orderStatus = document.querySelector("#order-status");
const refresh = document.querySelector("#refresh-orders");
const purchaseStatus = document.querySelector("#purchase-status");
let member = null;
let orderRequest = 0;

// 제목이 일치하는 책에만 표지 그림을 적용합니다.
const coverArt = new Map([
  ["달빛을 빌려주는 서점", ["#24305b", `
    <circle cx="52" cy="25" r="15" fill="#fff1b4"/><circle cx="58" cy="20" r="13" fill="#24305b"/>
    <path d="M18 22h6m-3-3v6m9 11h5m-2-3v6M66 48h6m-3-3v6" stroke="#ffe69e"/>
    <path fill="#bd6651" d="M12 118V63L43 44l31 19v55"/>
    <path fill="#ffdb8b" d="M18 71h28v29H18zM52 71h16v47H52z"/>
    <path stroke="#713f41" stroke-width="3" d="M18 85h28M32 71v29M10 64h66M8 118h74"/>
    <path fill="#172344" d="M0 110h49v8H0z"/> `]],
  ["두 번째 여름의 지도", ["#66c9ca", `
    <path fill="#ffedb9" d="M0 0h30Q60 24 32 44T52 75Q76 73 82 94v24H0"/>
    <path fill="#79ac72" d="M0 0h22Q52 24 24 43T45 82Q70 82 82 107v11H0"/>
    <path d="M16 107Q69 98 29 78T21 40T22 18" fill="none" stroke="#fff7d8" stroke-dasharray="4 3" stroke-width="2"/>
    <path stroke="#c34428" stroke-width="3" d="M16 12l12 12m0-12L16 24"/>
    <path fill="white" d="M61 33v21H48zm3 7v14h10zM47 57h28l-5 5H52z"/> `]],
  ["고양이가 쓴 기상 일기", ["#f6bd59", `
    <circle cx="57" cy="24" r="13" fill="#fff394"/>
    <path fill="#fff9e6" d="M20 43a9 9 0 0 1 3-18 14 14 0 0 1 27 2 8 8 0 0 1 1 16"/>
    <path stroke="#497a91" stroke-width="3" d="M22 49l-3 7m16-7-3 7m16-7-3 7"/>
    <path fill="#343347" d="M8 118V61l19 14q15-5 30 0l18-14v57"/>
    <g fill="#fffad8"><circle cx="27" cy="91" r="7"/><circle cx="56" cy="91" r="7"/></g>
    <path stroke="#292536" stroke-width="4" d="M29 85v11m29-11v11"/>
    <path fill="#ffad9e" d="M37 100h10l-5 5z"/> `]],
  ["골목 끝의 작은 천문대", ["#463779", `
    <path stroke="#fff0b5" d="M15 16h8m-4-4v8m36 7h10m-5-5v10M34 36h5m-2-3v6M68 9h4m-2-2v4"/>
    <circle cx="43" cy="76" r="29" fill="#a69ddf"/>
    <path fill="#ffdb95" d="M22 70a21 21 0 0 1 42 0v38H22"/>
    <path stroke="#25264e" stroke-width="7" d="M43 56L63 39M22 72h42M43 89v19"/>
    <path fill="#201e46" d="M0 55l29 24v39H0M82 65L56 84v34h26"/>
    <path fill="#ffd674" d="M11 84h7v10h-7zm55 9h7v10h-7z"/> `]],
  ["커피 한 잔과 자바스크립트", ["#f9dd57", `
    <path fill="none" stroke="#885137" stroke-width="3" d="M33 41q7-5 0-12t0-13m14 25q7-5 0-12t0-13"/>
    <ellipse cx="43" cy="89" rx="33" ry="7" fill="#db9238"/>
    <circle cx="62" cy="65" r="11" fill="none" stroke="#fff9e5" stroke-width="6"/>
    <path fill="#fff9e5" d="M15 49h47v17a23.5 23.5 0 0 1-47 0"/>
    <ellipse cx="38.5" cy="50" rx="22" ry="5" fill="#633523"/>
    <path stroke="#482b25" stroke-width="3" fill="none" d="M31 63l-6 6 6 6m14 0 6-6-6-6m-5-2-4 16"/> `]],
  ["토요일의 옥상 정원", ["#f5c6b4", `
    <circle cx="54" cy="26" r="16" fill="#fff1b7"/>
    <path fill="#bb8790" d="M0 118V49h17v19h15v12h24V59h13V45h13v73"/>
    <path stroke="#205744" stroke-width="3" d="M41 95V31M41 70L18 49M41 58l22-21"/>
    <path fill="#29785b" d="M41 47Q14 42 21 19Q44 23 41 47M43 58Q41 30 68 33Q70 54 43 58M40 71Q13 74 12 47Q37 45 40 71M42 82Q45 56 73 63Q69 84 42 82"/>
    <path fill="#bd5130" d="M24 83h35l-5 27H29z"/>
    <path stroke="#f0834f" stroke-width="7" d="M21 85h41"/>
    <path fill="#284a43" d="M0 109h82v9H0z"/> `]],
]);

function bookCard(book) {
  const card = document.createElement("article");
  card.dataset.bookId = book.id;
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.style.setProperty("--tone", String((book.id % 6) * 55 + 95));
  cover.setAttribute("aria-hidden", "true");
  const art = coverArt.get(book.title.trim());
  if (art) {
    const [background, drawing] = art;
    cover.style.background = background;
    // 고정된 SVG 도형만 사용하고 DB 문자열은 마크업에 삽입하지 않습니다.
    cover.innerHTML = '<svg viewBox="0 0 82 118">' + drawing + '</svg>';
  }
  const info = document.createElement("div");
  const title = document.createElement("h3");
  const author = document.createElement("p");
  const price = document.createElement("strong");
  title.textContent = book.title;
  author.textContent = book.author;
  price.textContent = won.format(book.price) + "원";
  info.append(title, author, price);
  const actions = document.createElement("div");
  actions.className = "purchase";
  const quantity = document.createElement("input");
  Object.assign(quantity, { type: "number", min: "1", max: "10", step: "1", value: "1", required: true });
  quantity.setAttribute("aria-label", book.title + " 구매 수량");
  const buy = document.createElement("button");
  buy.textContent = "구매";
  buy.disabled = Boolean(member?.pending);
  buy.addEventListener("click", () => purchaseBook(book, quantity));
  actions.append(quantity, buy);
  info.append(actions);
  card.append(cover, info);
  return card;
}

async function loadBooks() {
  const current = ++requestId;
  const term = input.value.trim();
  heading.textContent = term ? "검색 결과" : "전체 도서";
  reset.hidden = !term;
  list.replaceChildren();
  count.textContent = "";
  message.textContent = "도서를 불러오는 중입니다…";

  const config = window.bookstoreConfig;
  if (!config?.url || !config.publishableKey || config.url === "YOUR_PROJECT_URL" ||
      config.publishableKey === "YOUR_PUBLISHABLE_KEY") {
    message.textContent = "config.js에 Supabase 프로젝트 URL과 Publishable key를 입력해 주세요.";
    return;
  }
  if (!window.supabase) {
    message.textContent = "Supabase SDK를 불러오지 못했습니다. 연결을 확인하고 새로고침해 주세요.";
    return;
  }

  try {
    if (!client) {
      client = window.supabase.createClient(config.url, config.publishableKey);
      client.auth.onAuthStateChange((event, session) => {
        showSession(session);
        if (event === "SIGNED_OUT") authMessage("");
      });
    }
    let query = client.from("books").select("id, title, author, price");
    if (term) {
      // 검색어에 포함된 SQL 패턴 문자는 일반 문자로 처리합니다.
      const escaped = term.replace(/[\\%_]/g, "\\$&");
      query = query.ilike("title", "%" + escaped + "%");
    }
    const { data, error } = await query.order("id");
    if (error) throw error;
    // 이전 요청이 뒤늦게 완료되어도 최근 검색 결과를 유지합니다.
    if (current !== requestId) return;
    count.textContent = data.length + "권";
    message.textContent = data.length ? "" : term ? "검색 결과가 없습니다." : "등록된 도서가 없습니다.";
    list.replaceChildren(...data.map(bookCard));
  } catch (error) {
    if (current !== requestId) return;
    console.error("도서 조회 실패", error);
    message.textContent = "도서를 불러오지 못했습니다. 연결과 Supabase 설정을 확인한 뒤 다시 검색해 주세요.";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadBooks();
});
reset.addEventListener("click", () => {
  input.value = "";
  loadBooks();
  input.focus();
});
input.addEventListener("input", () => {
  if (!input.value.trim() && !reset.hidden) loadBooks();
});
const authForm = document.querySelector("#auth");
const email = document.querySelector("#email");
const password = document.querySelector("#password");
const display = document.querySelector("#email-display");
const login = document.querySelector("#login");
const signup = document.querySelector("#signup");
const logout = document.querySelector("#logout");
const submit = authForm.querySelector("button[type=submit]");
const authStatus = document.querySelector("#auth-status");
let registering = false;
let busy = false;

function authMessage(text, error = false) {
  authStatus.textContent = text;
  authStatus.classList.toggle("error", error);
}

function closeAuth() {
  authForm.reset();
  authForm.hidden = true;
  login.setAttribute("aria-expanded", "false");
  signup.setAttribute("aria-expanded", "false");
  authMessage("");
}

function openAuth(isSignup) {
  registering = isSignup;
  password.value = "";
  password.autocomplete = registering ? "new-password" : "current-password";
  submit.textContent = registering ? "회원가입" : "로그인";
  document.querySelector("#auth-title").textContent = submit.textContent;
  login.setAttribute("aria-expanded", String(!registering));
  signup.setAttribute("aria-expanded", String(registering));
  authForm.hidden = false;
  authMessage("");
  email.focus();
}

function showSession(session) {
  const signedIn = Boolean(session?.user);
  login.hidden = signup.hidden = signedIn;
  logout.hidden = display.hidden = !signedIn;
  display.textContent = session?.user?.email ?? "";
  if (signedIn && !authForm.hidden) closeAuth();
  const id = session?.user?.id;
  if (id === member?.id) return;
  // 같은 계정으로 다시 로그인해도 이전 요청과 구분합니다.
  member = id ? { id, pending: false } : null;
  orderRequest++;
  orders.hidden = !member;
  orderList.replaceChildren();
  orderStatus.textContent = "";
  setPurchaseState(false, "");
  if (member) {
    const owner = member;
    // 인증 콜백이 끝난 뒤 Supabase에 조회를 요청합니다.
    setTimeout(() => {
      if (owner === member) loadOrders();
    }, 0);
  }
}

function setPurchaseState(pending, text, error = false) {
  if (member) member.pending = pending;
  list.querySelectorAll(".purchase button").forEach(button => button.disabled = pending);
  purchaseStatus.textContent = text;
  purchaseStatus.classList.toggle("error", error);
}

async function purchaseBook(book, input) {
  const owner = member;
  if (!owner) {
    openAuth(false);
    authMessage("모의 구매를 하려면 먼저 로그인해 주세요.");
    return;
  }
  if (owner.pending || busy) return;
  const quantity = input.valueAsNumber;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    setPurchaseState(false, "수량은 1~10 사이의 정수로 입력해 주세요.", true);
    input.focus();
    return;
  }
  const total = won.format(book.price * quantity);
  if (!window.confirm([book.title, "수량 " + quantity + "권", "예상 금액 " + total + "원",
    "실제 결제 없이 모의 구매하시겠습니까?"].join("\n"))) return;

  setPurchaseState(true, "모의 구매 처리 중입니다…");
  try {
    const { data, error } = await client.rpc("purchase_book", {
      p_book_id: book.id, p_quantity: quantity,
    });
    if (error) throw error;
    if (!Number.isInteger(data)) throw new Error("주문 번호가 없습니다.");
  } catch {
    if (owner === member) {
      setPurchaseState(false, "구매 완료를 확인하지 못했습니다. 다시 시도하기 전에 내 주문을 새로고침해 주세요.", true);
    }
    return;
  }
  if (owner !== member) return;
  setPurchaseState(false, "모의 구매가 완료되었습니다");
  input.value = "1";
  await loadOrders();
}

function orderRow(order) {
  const row = document.createElement("li");
  const title = document.createElement("h3");
  const date = document.createElement("time");
  const detail = document.createElement("span");
  const total = document.createElement("strong");
  title.textContent = order.book_title;
  date.dateTime = order.created_at;
  date.textContent = new Date(order.created_at).toLocaleString("ko-KR");
  detail.textContent = won.format(order.unit_price) + "원 × " + order.quantity + "권";
  total.textContent = won.format(order.unit_price * order.quantity) + "원";
  row.append(title, date, detail, total);
  return row;
}

async function loadOrders() {
  if (!member) return;
  const current = ++orderRequest;
  refresh.disabled = true;
  orderStatus.textContent = "주문을 불러오는 중입니다…";
  try {
    const { data, error } = await client.from("orders")
      .select("book_title, quantity, unit_price, created_at")
      .eq("user_id", member.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
    if (error) throw error;
    if (current !== orderRequest) return;
    orderList.replaceChildren(...data.map(orderRow));
    orderStatus.textContent = data.length ? "" : "아직 주문한 도서가 없습니다.";
  } catch {
    if (current !== orderRequest) return;
    orderList.replaceChildren();
    orderStatus.textContent = "주문을 불러오지 못했습니다. 새로고침을 눌러 주세요.";
  } finally {
    if (current === orderRequest) refresh.disabled = false;
  }
}

refresh.addEventListener("click", loadOrders);

const authErrors = {
  invalid_credentials: "이메일 또는 비밀번호가 올바르지 않습니다.",
  email_not_confirmed: "이메일 인증을 완료한 후 로그인해 주세요.",
  user_already_exists: "이미 가입한 이메일입니다. 로그인해 주세요.",
  email_exists: "이미 가입한 이메일입니다. 로그인해 주세요.",
  email_address_invalid: "유효한 이메일 주소를 입력해 주세요.",
  weak_password: "비밀번호가 너무 약합니다. 더 길고 복잡하게 입력해 주세요.",
  over_request_rate_limit: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  over_email_send_rate_limit: "인증 메일 발송 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
};

async function requestAuth(action) {
  if (busy) return;
  if (!client) {
    authMessage("Supabase 연결 설정을 확인하고 새로고침해 주세요.", true);
    return;
  }
  const controls = document.querySelectorAll("#account button, #auth button, #auth input");
  busy = true;
  controls.forEach(control => control.disabled = true);
  authMessage(action + " 처리 중입니다…");
  try {
    if (action === "로그아웃") {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      showSession(null);
      authMessage("로그아웃했습니다.");
      return;
    }
    const credentials = { email: email.value.trim(), password: password.value };
    const { data, error } = registering
      ? await client.auth.signUp(credentials)
      : await client.auth.signInWithPassword(credentials);
    if (error) throw error;
    if (registering && !data.session) {
      openAuth(false);
      authMessage("회원가입을 마치려면 이메일 확인이 필요합니다. 메일의 인증 링크를 누른 뒤 로그인해 주세요.");
      return;
    }
    if (!data.session) throw new Error("세션이 없습니다.");
    showSession(data.session);
    authMessage(registering ? "회원가입이 완료되어 로그인했습니다." : "로그인했습니다.");
  } catch (error) {
    authMessage(authErrors[error.code] ?? action + "에 실패했습니다. 연결 상태와 입력 내용을 확인해 주세요.", true);
  } finally {
    password.value = "";
    controls.forEach(control => control.disabled = false);
    busy = false;
  }
}

login.addEventListener("click", () => openAuth(false));
signup.addEventListener("click", () => openAuth(true));
logout.addEventListener("click", () => requestAuth("로그아웃"));
document.querySelector("#cancel").addEventListener("click", closeAuth);
authForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!email.validity.valid) {
    authMessage("올바른 이메일 주소를 입력해 주세요.", true);
    email.focus();
  } else if (!password.value) {
    authMessage("비밀번호를 입력해 주세요.", true);
    password.focus();
  } else {
    requestAuth(registering ? "회원가입" : "로그인");
  }
});

loadBooks();
