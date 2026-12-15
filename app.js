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

function bookCard(book) {
  const card = document.createElement("article");
  card.dataset.bookId = book.id;
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.style.setProperty("--tone", String((book.id % 6) * 55 + 95));
  cover.setAttribute("aria-hidden", "true");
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
