// Accounts added by the SeedDb action of Users.API. They are only for the demo.
const ACCOUNTS = {
  admin: { userName: "admin", password: "admin" },
  user: { userName: "user", password: "user" }
};
const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack"];

const pages = {
  categories: {
    title: "Categories",
    singular: "category",
    columns: [
      { label: "Name", value: c => c.name },
      { label: "Foods", value: c => c.foodNamesR || "-" },
      { label: "Food count", value: c => c.foodCountR, number: true }
    ],
    fields: [{ name: "name", label: "Name", maxLength: 50, required: true }]
  },
  foods: {
    title: "Foods",
    singular: "food",
    columns: [
      { label: "Name", value: f => f.name },
      { label: "Category", value: f => f.categoryNameR },
      { label: "Serving", value: f => f.servingDescription || "-" },
      { label: "Calories", value: f => f.calories, number: true },
      { label: "Protein (g)", value: f => f.proteinGramsR, number: true },
      { label: "Vegan", value: f => f.isVeganR }
    ],
    fields: [
      { name: "name", label: "Name", maxLength: 100, required: true },
      { name: "servingDescription", label: "Serving", maxLength: 50 },
      { name: "calories", label: "Calories", type: "number", min: 0, max: 5000, step: 1, required: true },
      { name: "proteinGrams", label: "Protein (g)", type: "number", min: 0, max: 1000, step: "any", required: true },
      { name: "categoryId", label: "Category", type: "select", source: "categories", required: true },
      { name: "isVegan", label: "Vegan", type: "checkbox" }
    ]
  },
  meals: {
    title: "Meals",
    singular: "meal",
    columns: [
      { label: "Title", value: m => m.title },
      { label: "Type", value: m => m.mealTypeR },
      { label: "Date", value: m => m.mealDateR },
      { label: "Foods", value: m => m.foodNamesR || "-" },
      { label: "Total calories", value: m => m.foodsR.reduce((sum, f) => sum + f.calories, 0), number: true },
      { label: "Notes", value: m => m.notes || "-" }
    ],
    fields: [
      { name: "title", label: "Title", maxLength: 50, required: true },
      { name: "mealType", label: "Type", type: "select", options: MEAL_TYPES.map((name, id) => ({ id, name })), required: true },
      { name: "mealDate", label: "Date", type: "datetime-local", required: true },
      { name: "foodIds", label: "Foods (Ctrl or Cmd to select more than one)", type: "multiselect", source: "foods", required: true },
      { name: "notes", label: "Notes", maxLength: 200 }
    ]
  },
  users: {
    title: "Users",
    adminOnly: true,
    readOnly: true,
    columns: [
      { label: "User name", value: u => u.userName },
      { label: "Roles", value: u => u.roleNamesR || "-" },
      { label: "Status", value: u => u.statusTitleR },
      { label: "Registered", value: u => u.registrationDateR }
    ]
  }
};

const $ = id => document.getElementById(id);

let tokens = null;
let currentPage = "categories";
let editingId = 0;

function isAdmin() {
  return $("account").value === "admin";
}

function showMessage(text, isError = false) {
  $("message").textContent = text;
  $("message").className = isError ? "error" : "";
}

function send(path, method = "GET", body) {
  const headers = {};
  if (tokens)
    headers.Authorization = tokens.jwt;
  if (body)
    headers["Content-Type"] = "application/json";
  return fetch(`/api/${path}`, { method, headers, body: body && JSON.stringify(body) });
}

async function getTokens() {
  tokens = null;
  const account = ACCOUNTS[$("account").value];
  if (account)
    tokens = await api("token", "POST", account);
}

let refreshing = null;

function refreshTokens() {
  refreshing ??= send("refreshtoken", "POST", tokens)
    .then(async response => {
      if (response.ok)
        tokens = await response.json();
      else
        await getTokens();
    })
    .finally(() => refreshing = null);
  return refreshing;
}

async function api(path, method, body) {
  let response = await send(path, method, body);
  if (response.status === 401 && tokens) {
    await refreshTokens();
    response = await send(path, method, body);
  }
  if (response.status === 204)
    return null;
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch { }
  if (!response.ok)
    throw new Error(errorText(response.status, data));
  return data;
}

function errorText(status, data) {
  if (status === 401)
    return "401 Unauthorized: a token is needed for this request.";
  if (status === 403)
    return "You are not authorized for this operation.";
  if (data?.message)
    return data.message;
  if (data?.errors)
    return Object.values(data.errors).flat().join(" ");
  if (status >= 500)
    return "The service could not be reached or returned an error. Check that Users.API and Calories.API are running.";
  return typeof data === "string" && data ? data : `The request failed (${status}).`;
}

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function render() {
  $("tabs").replaceChildren(...Object.entries(pages)
    .filter(([, page]) => isAdmin() || !page.adminOnly)
    .map(([key, page]) => {
      const button = element("button", { type: "button", textContent: page.title, onclick: () => openPage(key) });
      if (key === currentPage)
        button.setAttribute("aria-current", "page");
      return button;
    }));
}

async function openPage(key, message = "") {
  currentPage = key;
  render();
  const page = pages[key];
  const canEdit = isAdmin() && !page.readOnly;
  $("title").textContent = page.title;
  $("add").hidden = !canEdit;
  $("head").replaceChildren();
  $("body").replaceChildren();
  showMessage(message || "Loading...");

  try {
    const items = await api(key) ?? [];
    if (key !== currentPage)
      return;
    const headers = page.columns.map(c => element("th", { textContent: c.label, className: c.number ? "number" : "" }));
    if (canEdit)
      headers.push(element("th"));
    $("head").replaceChildren(element("tr", {}, ...headers));
    $("body").replaceChildren(...items.map(item => {
      const cells = page.columns.map(c => element("td", { textContent: c.value(item), className: c.number ? "number" : "" }));
      if (canEdit)
        cells.push(element("td", { className: "row-actions" },
          element("button", { type: "button", textContent: "Edit", onclick: () => openEditor(item) }),
          element("button", { type: "button", textContent: "Delete", className: "danger", onclick: () => remove(item) })));
      return element("tr", {}, ...cells);
    }));
    showMessage(message || (items.length ? "" : `There are no ${key} yet.`));
  } catch (error) {
    showMessage(error.message, true);
  }
}

function createInput(field, item, options) {
  if (field.type === "select" || field.type === "multiselect") {
    const multiple = field.type === "multiselect";
    const selected = item ? [item[field.name]].flat() : [];
    return element("select", { name: field.name, required: !!field.required, multiple },
      ...options.map(o => element("option", { value: o.id, textContent: o.name, selected: selected.includes(o.id) })));
  }
  const input = element("input", { name: field.name, type: field.type ?? "text", required: !!field.required });
  for (const key of ["min", "max", "step", "maxLength"])
    if (field[key] !== undefined)
      input[key] = field[key];
  if (field.type === "checkbox")
    input.checked = !!item?.[field.name];
  else if (item)
    input.value = item[field.name] ?? "";
  return input;
}

async function openEditor(item) {
  const page = pages[currentPage];
  try {
    const inputs = await Promise.all(page.fields.map(async field => {
      const options = field.source ? await api(field.source) ?? [] : field.options;
      const values = item && field.name === "foodIds" ? { foodIds: item.foodsR.map(f => f.id) } : item;
      const input = createInput(field, values, options);
      return field.type === "checkbox"
        ? element("label", { className: "check" }, input, field.label)
        : element("label", {}, field.label, input);
    }));
    editingId = item?.id ?? 0;
    $("editor-title").textContent = `${item ? "Edit" : "Add"} ${page.singular}`;
    $("editor-error").textContent = "";
    $("fields").replaceChildren(...inputs);
    $("dialog").showModal();
  } catch (error) {
    showMessage(error.message, true);
  }
}

function readEditor() {
  const body = { id: editingId };
  for (const field of pages[currentPage].fields) {
    const input = $("editor").elements[field.name];
    if (field.type === "checkbox")
      body[field.name] = input.checked;
    else if (field.type === "multiselect")
      body[field.name] = [...input.selectedOptions].map(o => Number(o.value));
    else if (field.type === "number" || field.type === "select")
      body[field.name] = Number(input.value);
    else
      body[field.name] = input.value;
  }
  return body;
}

async function remove(item) {
  if (!confirm(`Delete "${item.name ?? item.title}"?`))
    return;
  try {
    const response = await api(`${currentPage}/${item.id}`, "DELETE");
    openPage(currentPage, response.message);
  } catch (error) {
    showMessage(error.message, true);
  }
}

$("editor").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    const response = await api(currentPage, editingId ? "PUT" : "POST", readEditor());
    $("dialog").close();
    openPage(currentPage, response.message);
  } catch (error) {
    $("editor-error").textContent = error.message;
  }
});

$("add").addEventListener("click", () => openEditor());
$("cancel").addEventListener("click", () => $("dialog").close());

async function start() {
  $("body").replaceChildren();
  try {
    await getTokens();
    await openPage(pages[currentPage].adminOnly && !isAdmin() ? "categories" : currentPage);
  } catch (error) {
    render();
    $("add").hidden = true;
    showMessage(error.message, true);
  }
}

$("account").addEventListener("change", start);
start();
