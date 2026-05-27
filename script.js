const firebaseConfig = {
    apiKey: "AIzaSyCARPqjaTNbfokyWLBEm6dU6tTeeq1C5cs",
    authDomain: "webquanan-da44b.firebaseapp.com",
    databaseURL: "https://webquanan-da44b-default-rtdb.firebaseio.com",
    projectId: "webquanan-da44b",
    storageBucket: "webquanan-da44b.firebasestorage.app",
    messagingSenderId: "385784769658",
    appId: "1:385784769658:web:fc097c7ace4228a991ffc3"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

const defaultProducts = [
    { id: 1, name: "Mì Trộn Hải Sản Cay", price: 45000, category: "mon-nuoc", img: "https://images.unsplash.com/photo-1608897013039-887f21d8c804?w=500" },
    { id: 2, name: "Chân Gà Sả Tắc", price: 50000, category: "mon-kho", img: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500" },
    { id: 3, name: "Combo Xiên Chiên", price: 35000, category: "mon-kho", img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500" },
    { id: 4, name: "Trà Sữa Trân Châu Lớn", price: 30000, category: "do-uong", img: "https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=500" },
    { id: 5, name: "Bánh Mì Dân Tổ", price: 35000, category: "mon-kho", img: "https://images.unsplash.com/photo-1509722747041-616f39b57569?w=500" },
    { id: 6, name: "Khoai Tây Lắc Phô Mai", price: 25000, category: "mon-kho", img: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500" }
];

let products = [];
let cart = [];
const shippingFee = 15000;
let fakeOrdersDatabase = {};
let usersDatabase = [];
let reviewsDatabase = {};
let combos = [];


let currentUser = null;
let currentGeneratedOTP = null;
let tempRegisterData = {};
let adminSelectedChatPhone = null;
let globalShopStatus = "open";

function showToast(message, isError = false) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "custom-toast";
    if (isError) {
        toast.style.borderLeftColor = "#ee5253";
    }
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function() {
        toast.remove();
    }, 4000);
}

function initFirebaseRealtime() {
    database.ref('setting/shopStatus').on('value', function(snapshot) {
        const status = snapshot.val();
        globalShopStatus = status ? status : "open";
        
        const userBadge = document.getElementById("shopStatus");
        const closedNotice = document.getElementById("shopClosedNotice");
        const homeCtaBtn = document.getElementById("homeCtaBtn");

        if (userBadge) {
            if (globalShopStatus === "open") {
                userBadge.textContent = "Đang mở cửa";
                userBadge.style.borderColor = "#10ac84";
                userBadge.style.color = "#10ac84";
                if(closedNotice) closedNotice.style.display = "none";
                if(homeCtaBtn) {
                    homeCtaBtn.textContent = "Xem Menu Ngay";
                    homeCtaBtn.style.backgroundColor = "var(--primary)";
                }
            } else {
                userBadge.textContent = "Đã đóng cửa";
                userBadge.style.borderColor = "#ee5253";
                userBadge.style.color = "#ee5253";
                if(closedNotice) closedNotice.style.display = "block";
                if(homeCtaBtn) {
                    homeCtaBtn.textContent = "Quán Đang Đóng Cửa";
                    homeCtaBtn.style.backgroundColor = "#555";
                }
            }
        }

        const adminBtn = document.getElementById("adminToggleShopStatusBtn");
        if (adminBtn) {
            if (globalShopStatus === "open") {
                adminBtn.textContent = "Đang mở cửa";
                adminBtn.style.backgroundColor = "#10ac84";
            } else {
                adminBtn.textContent = "Đã đóng cửa";
                adminBtn.style.backgroundColor = "#ee5253";
            }
        }
    });

   database.ref('products').on('value', function(snapshot) {
        const data = snapshot.val();
        // Chỉ cập nhật mảng products nếu có dữ liệu, nếu không sẽ để rỗng
        products = data ? Object.values(data) : [];
        
        if (document.getElementById("menuContainer")) filterProducts();
        if (document.getElementById("adminProductManageContainer")) adminRenderProductManage();
    });

    database.ref('reviews').on('value', function(snapshot) {
        reviewsDatabase = snapshot.val() || {};
        filterProducts();
        adminRenderReviewsManage();
    });

    database.ref('orders').on('value', function(snapshot) {
        const data = snapshot.val();
        fakeOrdersDatabase = data ? data : {};
        const trackResultBox = document.getElementById("trackResult");
        if (trackResultBox && trackResultBox.style.display === "block") trackOrder();
        adminRenderOrders();
    });

    database.ref('users').on('value', function(snapshot) {
        database.ref("combos").on("value", function(snapshot){

    const data = snapshot.val();

    combos = data
        ? Object.values(data)
        : [];

    renderCombos();

renderAdminCombos();
});
        const data = snapshot.val();
        if (data) {
            usersDatabase = Object.values(data);
            if (currentUser) {
                for (let i = 0; i < usersDatabase.length; i++) {
                    if (usersDatabase[i].phone === currentUser.phone) {
                        currentUser = usersDatabase[i];
                        break;
                    }
                }
            }
        }
        adminRenderUsers();
    });

    initChatSystemRealtime();
}

function adminToggleShopStatus() {
    const nextStatus = (globalShopStatus === "open") ? "closed" : "open";
    database.ref('setting/shopStatus').set(nextStatus);
}

function switchPage(pageId) {
    const overlay = document.getElementById("pageOverlay");
    if (!overlay) return;
    overlay.classList.add("trigger");

    setTimeout(function() {
        const pages = document.getElementsByClassName("page-section");
        for (let i = 0; i < pages.length; i++) { pages[i].classList.remove("active"); }
        document.getElementById(pageId).classList.add("active");

        const links = document.getElementsByClassName("nav-link");
        for (let i = 0; i < links.length; i++) { links[i].classList.remove("active"); }

        const activeLinks = document.getElementsByClassName("nav-link");
        for(let i = 0; i < activeLinks.length; i++) {
            if(activeLinks[i].getAttribute("onclick") && activeLinks[i].getAttribute("onclick").includes(pageId)) {
                activeLinks[i].classList.add("active");
            }
        }
        setTimeout(function() { overlay.classList.remove("trigger"); }, 100);
    }, 400);
}

function filterProducts() {
    const container = document.getElementById("menuContainer");
    if (!container) return;
    
    const searchInpEl = document.getElementById("searchInp");
    const categoryFilterEl = document.getElementById("categoryFilter");
    const priceFilterEl = document.getElementById("priceFilter");

    const searchVal = searchInpEl ? searchInpEl.value.toLowerCase() : "";
    const catVal = categoryFilterEl ? categoryFilterEl.value : "all";
    const priceVal = priceFilterEl ? priceFilterEl.value : "all";
    
    container.innerHTML = "";

    for (let i = 0; i < products.length; i++) {
        const item = products[i];
        if (!item) continue;
        
        const matchSearch = item.name.toLowerCase().includes(searchVal);
        const matchCat = (catVal === "all") || (item.category === catVal);
        
        let matchPrice = true;
        if (priceVal === "low") matchPrice = item.price < 35000;
        if (priceVal === "high") matchPrice = item.price >= 35000;

        if (matchSearch && matchCat && matchPrice) {
            let reviewsHTML = "";
            if (reviewsDatabase[item.id]) {
                const itemReviews = reviewsDatabase[item.id];
                for (let rKey in itemReviews) {
                    reviewsHTML += `
                        <div class="review-comment-item">
                            <strong>${itemReviews[rKey].reviewer}:</strong> ${itemReviews[rKey].comment}
                        </div>
                    `;
                }
            } else {
                reviewsHTML = `<div style="font-size:11px; color:#555; text-align:left;">Chưa có đánh giá nào cho món này.</div>`;
            }

            container.innerHTML += `
                <div class="product-card">
                    <img src="${item.img}" class="product-img" alt="${item.name}">
                    <div class="product-info">
                        <div class="product-title">${item.name}</div>
                        <div class="product-price">${item.price.toLocaleString()}đ</div>
                        <button class="add-btn" onclick="addToCart(${item.id})">Thêm vào giỏ</button>
                        
                        <div class="reviews-section-wrapper">
                            <div style="font-size:11px; font-weight:bold; color:var(--primary); margin-bottom:5px; text-transform:uppercase;">⭐ Đánh giá (${reviewsDatabase[item.id] ? Object.keys(reviewsDatabase[item.id]).length : 0})</div>
                            ${reviewsHTML}
                        </div>
                    </div>
                </div>
            `;
        }
    }
}

function sendOTP() {
    const name = document.getElementById("regName").value.trim();
    const phone = document.getElementById("regPhone").value.trim();

    if (!name || !phone) {
        showToast("Vui lòng nhập đầy đủ Họ tên và Số điện thoại!", true);
        return;
    }

    if (isNaN(phone)) {
        showToast("Số điện thoại bắt buộc phải là các ký tự số!", true);
        return;
    }

    if (phone === "14092006") {
        showToast("Vui lòng sử dụng ô Đăng Nhập Quyền Admin ở bên dưới!", true);
        return;
    }

    const vnf_regex = /((03|05|07|08|09)+([0-9]{8})\b)/g;
    if (vnf_regex.test(phone) === false) {
        showToast("Số điện thoại không đúng định dạng Việt Nam!", true);
        return;
    }

    currentGeneratedOTP = Math.floor(1000 + Math.random() * 9000);
    tempRegisterData = { name: name, phone: phone };
    document.getElementById("otpVerificationZone").style.display = "block";
    
    const smsBox = document.getElementById("smsBox");
    smsBox.innerHTML = "💬 [SMS ĐÃ GỬI] Mã xác thực OTP của bạn tại Xì Sụp Quán là: <span style='font-size:18px; color:#ff9f43;'> " + currentGeneratedOTP + "</span>";
}

function verifyOTP() {
    const enteredOTP = +document.getElementById("otpInput").value;

    if (enteredOTP === currentGeneratedOTP) {
        let role = "User";
        currentUser = { name: tempRegisterData.name, phone: tempRegisterData.phone, role: role, address: "" };
        
        let userExists = false;
        for (let i = 0; i < usersDatabase.length; i++) {
            if (usersDatabase[i].phone === tempRegisterData.phone) {
                userExists = true;
                currentUser = usersDatabase[i];
                break;
            }
        }
        
        if (!userExists) {
            const currentTime = new Date().toLocaleTimeString().substring(0, 5);
            database.ref('users/' + tempRegisterData.phone).set({
                name: tempRegisterData.name,
                phone: tempRegisterData.phone,
                role: role,
                joinTime: currentTime,
                address: ""
            });
        }

        showToast("Xác thực đăng ký thành công!");
        document.getElementById("regName").value = "";
        document.getElementById("regPhone").value = "";
        document.getElementById("otpInput").value = "";
        document.getElementById("otpVerificationZone").style.display = "none";
        
        updateAuthUI();
        switchPage("checkoutPage");
        document.getElementById("orderName").value = currentUser.name;
        document.getElementById("orderPhone").value = currentUser.phone;
        
        initChatSystemRealtime();
    } else {
        showToast("Mã OTP không chính xác!", true);
    }
}



function updateAuthUI() {
    const authForm = document.getElementById("authForm");
    const loggedInDashboard = document.getElementById("loggedInDashboard");
    const accountTab = document.getElementById("accountTab");

    if (currentUser) {
        if(authForm) authForm.style.display = "none";
        if(loggedInDashboard) loggedInDashboard.style.display = "block";
        if(accountTab) accountTab.textContent = "👤 " + currentUser.name;
        if(document.getElementById("userDisplayName")) document.getElementById("userDisplayName").textContent = currentUser.name;
        if(document.getElementById("userDisplayPhone")) document.getElementById("userDisplayPhone").textContent = currentUser.phone;
    } else {
        if(authForm) authForm.style.display = "block";
        if(loggedInDashboard) loggedInDashboard.style.display = "none";
        if(accountTab) accountTab.textContent = "Đăng Ký";
    }
}

function logout() {
    currentUser = null;
    currentGeneratedOTP = null;
    tempRegisterData = {};
    updateAuthUI();
    showToast("Đã đăng xuất tài khoản thành công!");
    switchPage("homePage");
}

function toggleChatWindow() {
    if (!currentUser) {
        showToast("Vui lòng Đăng Ký / Đăng Nhập thành viên trước khi trò chuyện với Quán!", true);
        switchPage("accountPage");
        return;
    }
    const chatBody = document.getElementById("chatBody");
    if(!chatBody) return;
    if (chatBody.style.display === "none") {
        chatBody.style.display = "flex";
        document.getElementById("chatNotifCount").style.display = "none";
        document.getElementById("chatNotifCount").textContent = "0";
    } else {
        chatBody.style.display = "none";
    }
}

function closeChatWidgetComplete() {
    const chatBody = document.getElementById("chatBody");
    if (chatBody) {
        chatBody.style.display = "none";
    }
}

// ADMIN THU GỌN/ẨN NỘI DUNG PANEL CHAT
function toggleAdminChatPanelContent() {
    const layout = document.getElementById("adminChatLayoutContent");
    if (!layout) return;
    if (layout.style.display === "none") {
        layout.style.display = "flex";
    } else {
        layout.style.display = "none";
    }
}

function initChatSystemRealtime() {
    if (document.getElementById("chatMessagesContainer")) {
        const clientPhone = currentUser ? currentUser.phone : "Khach_An_Danh";
        database.ref('chats/' + clientPhone).on('value', function(snapshot) {
            const messagesData = snapshot.val();
            const container = document.getElementById("chatMessagesContainer");
            container.innerHTML = "";
            
            if (messagesData) {
                for (let key in messagesData) {
                    const msg = messagesData[key];
                    const senderClass = msg.sender === "Admin" ? "msg-admin" : "msg-user";
                    container.innerHTML += `<div class="msg-bubble ${senderClass}">${msg.text}</div>`;
                }
                container.scrollTop = container.scrollHeight;
                
                if (document.getElementById("chatBody").style.display === "none") {
                    document.getElementById("chatNotifCount").style.display = "inline-block";
                    document.getElementById("chatNotifCount").textContent = "!";
                }
            }
        });
    }

    if (document.getElementById("adminChatThreadsList")) {
        database.ref('chats').on('value', function(snapshot) {
            const allChats = snapshot.val() || {};
            const threadsList = document.getElementById("adminChatThreadsList");
            threadsList.innerHTML = "";
            
            for (let phone in allChats) {
                const activeClass = (phone === adminSelectedChatPhone) ? "active" : "";
                threadsList.innerHTML += `<div class="chat-thread-tab ${activeClass}" onclick="adminSelectChatThread('${phone}')">📱 SĐT: ${phone}</div>`;
            }
            
            if (adminSelectedChatPhone && allChats[adminSelectedChatPhone]) {
                adminRenderCurrentChatMessages(allChats[adminSelectedChatPhone]);
            }
        });
    }
}

function userSendChatMessage() {
    if (!currentUser) return;
    const inputEl = document.getElementById("chatInputMessage");
    const text = inputEl.value.trim();
    if (!text) return;

    database.ref('chats/' + currentUser.phone).push().set({
        sender: "User",
        text: text,
        time: new Date().toLocaleTimeString()
    });
    inputEl.value = "";
}

function handleChatKeyPress(e) {
    if (e.key === 'Enter') userSendChatMessage();
}

function adminSelectChatThread(phone) {
    adminSelectedChatPhone = phone;
    const currentHeader = document.getElementById("adminChatCurrentHeader");
    if (currentHeader) currentHeader.textContent = "Đang chat với: " + phone;
    
    const tabs = document.getElementsByClassName("chat-thread-tab");
    for (let i = 0; i < tabs.length; i++) {
        tabs[i].classList.remove("active");
        if (tabs[i].textContent.includes(phone)) tabs[i].classList.add("active");
    }

    database.ref('chats/' + phone).once('value', function(snapshot) {
        adminRenderCurrentChatMessages(snapshot.val());
    });
}

function adminRenderCurrentChatMessages(messagesData) {
    const container = document.getElementById("adminChatMessagesContainer");
    if (!container) return;
    container.innerHTML = "";
    
    if (messagesData) {
        for (let key in messagesData) {
            const msg = messagesData[key];
            const senderClass = msg.sender === "Admin" ? "msg-user" : "msg-admin";
            container.innerHTML += `<div class="msg-bubble ${senderClass}"><strong>${msg.sender}:</strong> ${msg.text}</div>`;
        }
        container.scrollTop = container.scrollHeight;
    }
}

function adminSendReplyMessage() {
    if (!adminSelectedChatPhone) {
        showToast("Vui lòng chọn một phòng chat bên cột trái!", true);
        return;
    }
    const inputEl = document.getElementById("adminChatInput");
    const text = inputEl.value.trim();
    if (!text) return;

    database.ref('chats/' + adminSelectedChatPhone).push().set({
        sender: "Admin",
        text: text,
        time: new Date().toLocaleTimeString()
    });
    inputEl.value = "";
}

function handleAdminChatKeyPress(e) {
    if (e.key === 'Enter') adminSendReplyMessage();
}

function adminAddNewProduct() {
    const nameEl = document.getElementById("adminProdName");
    const priceEl = document.getElementById("adminProdPrice");
    const catEl = document.getElementById("adminProdCat");
    const imgEl = document.getElementById("adminProdImg");

    if (!nameEl || !priceEl) return;

    const name = nameEl.value.trim();
    const price = +priceEl.value;
    const category = catEl ? catEl.value : "mon-kho";
    let imgLink = imgEl ? imgEl.value.trim() : "";

    if (!name || !price) {
        showToast("Vui lòng điền tên món ăn và giá tiền hợp lệ!", true);
        return;
    }

    if (!imgLink) {
        imgLink = "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500";
    }

    const newId = Date.now();
    database.ref('products/' + newId).set({ 
        id: newId, 
        name: name, 
        price: price, 
        category: category, 
        img: imgLink 
    });
    
    showToast("Đã thêm món ăn mới qua link URL thành công!");
    resetAdminProductForm();
}

function resetAdminProductForm() {
    const nameEl = document.getElementById("adminProdName");
    const priceEl = document.getElementById("adminProdPrice");
    const imgEl = document.getElementById("adminProdImg");

    if (nameEl) nameEl.value = "";
    if (priceEl) priceEl.value = "";
    if (imgEl) imgEl.value = "";
}

function adminRenderProductManage() {
    const container = document.getElementById("adminProductManageContainer");
    if (!container) return;
    container.innerHTML = "";
    
    for (let i = 0; i < products.length; i++) {
        const item = products[i];
        if (!item) continue;
        container.innerHTML += `
            <div class="admin-manage-item">
                <span class="item-name">${item.name}</span>
                <div class="item-controls">
                    <div class="price-input-wrapper">
                        <input type="text" id="editPrice_${item.id}" value="${item.price}">
                        <span class="unit">đ</span>
                    </div>
                    <button class="admin-action-btn btn-save" onclick="adminUpdateProductPrice(${item.id})">Lưu</button>
                    <button class="admin-action-btn btn-delete" onclick="adminDeleteProduct(${item.id})">Xóa</button>
                </div>
            </div>
        `;
    }
}

function adminUpdateProductPrice(id) {
    const inputEl = document.getElementById("editPrice_" + id);
    if (!inputEl) return;
    const newPrice = +inputEl.value;
    if (!newPrice || newPrice <= 0) {
        showToast("Vui lòng nhập mức giá tiền hợp lệ!", true);
        return;
    }
    database.ref('products/' + id).update({ price: newPrice });
    showToast("Đã cập nhật giá món ăn thành công!");
}

function adminDeleteProduct(id) {
    database.ref('products/' + id).remove();
    showToast("Đã xóa món ăn thành công!");
}

function adminRenderOrders() {
    const container = document.getElementById("adminOrdersContainer");
    if (!container) return;
    container.innerHTML = "";
    
    for (let phone in fakeOrdersDatabase) {
        const order = fakeOrdersDatabase[phone];
        if (!order) continue;
        
        let itemsListHTML = "";
        if (order.orderedItems) {
            let items = Array.isArray(order.orderedItems) ? order.orderedItems : Object.values(order.orderedItems);
            items.forEach(item => {
                itemsListHTML += `<li style="margin-left:15px; margin-top:2px; color:var(--primary);">• ${item.name} (x${item.quantity}) - ${(item.price * item.quantity).toLocaleString()}đ</li>`;
            });
        }

        let controlButtonsHTML = "";
        // Quy trình: Chờ duyệt -> Chế biến -> Giao hàng -> Hoàn thành
        if (order.status === "Chờ duyệt đơn... ⏳") {
            controlButtonsHTML = `
                <button class="add-btn" style="padding:6px; font-size:11px; border-color:#dfb76c; color:#dfb76c;" onclick="adminAcceptOrder('${phone}')">Nhận Đơn 👍</button>
                <button class="add-btn" style="padding:6px; font-size:11px; border-color:#ee5253; color:#ee5253;" onclick="adminRejectOrder('${phone}')">Từ Chối 👎</button>
            `;
        } else if (order.status === "Đang chế biến (Đầu bếp đang làm món)") {
            controlButtonsHTML = `
                <button class="add-btn" style="padding:6px; font-size:11px; border-color:#3b82f6; color:#3b82f6;" onclick="adminChangeOrderStatus('${phone}', 'Đang giao hàng 🚀')">Bắt đầu Giao hàng 🚀</button>
            `;
        } else if (order.status === "Đang giao hàng 🚀") {
            controlButtonsHTML = `
                <button class="add-btn" style="padding:6px; font-size:11px; border-color:#10ac84; color:#10ac84;" onclick="adminCompleteAndRemoveOrder('${phone}')">Hoàn Thành Đơn ✔</button>
            `;
        }

        container.innerHTML += `
            <div style="background:var(--bg-primary); padding:20px; border:1px solid var(--border); margin-bottom:15px; font-size:13px;">
                <p><strong>Khách hàng:</strong> ${order.customerName} (${phone})</p>
                <p><strong>Địa chỉ:</strong> ${order.deliveryAddress}</p>
                <p><strong>Thời gian:</strong> ${order.time}</p>
                <p><strong>Món ăn:</strong></p>
                <ul style="list-style:none; margin-bottom:10px;">${itemsListHTML}</ul>
                <p><strong>Trạng thái:</strong> <span style="color:var(--primary)">${order.status}</span></p>
                <div style="margin-top:15px; display:flex; gap:10px; align-items:center;">
                    ${controlButtonsHTML}
                </div>
            </div>
        `;
    }
}

function adminChangeOrderStatus(phone, newStatus) {
    database.ref('orders/' + phone).update({ status: newStatus }).then(() => {
        showToast("Đã cập nhật trạng thái đơn hàng!");
    });
}

function adminAcceptOrder(phone) {
    database.ref('orders/' + phone).update({ status: "Đang chế biến (Đầu bếp đang làm món)" });
    showToast("Đã tiếp nhận đơn hàng!");
}

function adminCompleteAndRemoveOrder(phone) {
    database.ref('orders/' + phone).update({ status: "Đã hoàn thành đơn ✔" });
    
    // Cấp lượt quay sau khi hoàn thành
    database.ref('users/' + phone).once('value', (snapshot) => {
        const uData = snapshot.val();
        const currentChance = (uData && uData.spinChance) ? uData.spinChance : 0;
        database.ref('users/' + phone).update({ spinChance: currentChance + 1 });
    });

    setTimeout(() => {
        database.ref('orders/' + phone).remove();
    }, 500);
    showToast("Đơn hàng hoàn thành và đã cấp lượt quay!");
}

function adminRejectOrder(phone) {
    database.ref('orders/' + phone).remove();
    showToast("Đã từ chối đơn hàng!");
}

function adminCancelOrderDirectly(phone) {
    database.ref('orders/' + phone).remove();
    showToast("Đã hủy đơn hàng!");
}

function adminAcceptOrder(phone) {
    database.ref('orders/' + phone).update({ status: "Đang chế biến (Đầu bếp đang làm món)" });
    showToast("Đã tiếp nhận đơn hàng thành công!");
}

// XÓA ĐÁNH GIÁ TRỰC TIẾP TỪ FIREBASE
function adminDeleteReview(prodId, reviewKey) {
    database.ref('reviews/' + prodId + '/' + reviewKey).remove();
    showToast("Đã xóa nhận xét của người dùng thành công!");
}

// KẾT XUẤT HIỂN THỊ DANH SÁCH REVIEW ĐỂ ADMIN QUẢN LÝ
function adminRenderReviewsManage() {
    const container = document.getElementById("adminReviewsManageContainer");
    if (!container) return;
    container.innerHTML = "";

    let hasReviews = false;

    for (let prodId in reviewsDatabase) {
        const prodReviews = reviewsDatabase[prodId];
        let productObj = null;
        for (let i = 0; i < products.length; i++) {
            if (products[i].id == prodId) {
                productObj = products[i];
                break;
            }
        }
        const productName = productObj ? productObj.name : "Món ăn #" + prodId;

        for (let reviewKey in prodReviews) {
            hasReviews = true;
            const item = prodReviews[reviewKey];
            container.innerHTML += `
                <div class="admin-manage-item" style="height:auto; padding:12px; gap:10px; align-items:flex-start;">
                    <div style="flex:1;">
                        <p style="font-size:11px; color:var(--primary); font-weight:bold; text-transform:uppercase; margin-bottom:2px;">🍔 Món: ${productName}</p>
                        <p><strong>${item.reviewer}:</strong> ${item.comment}</p>
                    </div>
                    <button class="admin-action-btn btn-delete" style="height:28px; padding:0 10px; font-size:10px; align-self:center;" onclick="adminDeleteReview('${prodId}', '${reviewKey}')">Xóa</button>
                </div>
            `;
        }
    }

    if (!hasReviews) {
        container.innerHTML = `<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:10px 0;">Chưa có nhận xét đám mây nào từ khách.</div>`;
    }
}

function adminCompleteAndRemoveOrder(phone) {
    database.ref('orders/' + phone).update({ status: "Đã hoàn thành đơn ✔" });
    setTimeout(function(){
        database.ref('orders/' + phone).remove();
    }, 500);
    showToast("Đơn hàng đã hoàn thành và dọn sạch khỏi bảng quản trị!");
}

function adminCancelOrderDirectly(phone) {
    database.ref('orders/' + phone).remove();
    showToast("Đã chủ động hủy và xóa đơn hàng của khách thành công!");
}

function adminRenderUsers() {
    const container = document.getElementById("adminUsersContainer");
    if (!container) return;
    container.innerHTML = "";

    for (let i = 0; i < usersDatabase.length; i++) {
        const user = usersDatabase[i];
        if (!user) continue;
        
        const deleteButtonHTML = user.phone !== "14092006" 
            ? `<button class="admin-action-btn btn-delete" style="padding: 6px 12px; font-size: 10px;" onclick="adminDeleteUser('${user.phone}')">Xóa</button>` 
            : `<span style="font-size:11px; color:var(--primary); font-weight:bold;">ROOT</span>`;

        const displayAddress = user.address ? user.address : "Chưa cập nhật địa chỉ";

        container.innerHTML += `
            <div class="admin-user-item">
                <div class="user-info-text">
                    <p><strong>${user.name}</strong> (${user.role})</p>
                    <p style="font-size:11px;">SĐT: ${user.phone} • Đăng ký: ${user.joinTime}</p>
                    <p style="font-size:11px; color:var(--primary); margin-top:2px;">🏠 ĐC: ${displayAddress}</p>
                </div>
                <div>${deleteButtonHTML}</div>
            </div>
        `;
    }
}

function adminDeleteUser(phone) {
    database.ref('users/' + phone).remove();
    showToast("Đã xóa người dùng thành công!");
}

function toggleCart() {
    const sidebar = document.getElementById("cartSidebar");
    const overlay = document.getElementById("backdropOverlay");
    if(sidebar) sidebar.classList.toggle("open");
    if(overlay) overlay.classList.toggle("active");
}

function addToCart(id) {
    let found = false;
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === id) {
            cart[i].quantity++;
            found = true;
            break;
        }
    }
    if (!found) {
        for (let i = 0; i < products.length; i++) {
            if (products[i] && products[i].id === id) {
                const p = products[i];
                cart.push({ id: p.id, name: p.name, price: p.price, quantity: 1 });
                break;
            }
        }
    }
    updateCart();
}

function addComboToCart(comboName, comboPrice) {
    let found = false;
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].name === comboName) {
            cart[i].quantity++;
            found = true;
            break;
        }
    }
    if (!found) { cart.push({ id: Date.now(), name: comboName, price: comboPrice, quantity: 1 }); }
    showToast("Đã thêm " + comboName + " vào giỏ hàng thành công!");
    updateCart();
}

function updateCart() {
    const cartItems = document.getElementById("cartItems");
    const cartCount = document.getElementById("cartCount");
    const subtotalEl = document.getElementById("subtotal");
    const totalPriceEl = document.getElementById("totalPrice");
    
    if(!cartItems) return;
    cartItems.innerHTML = "";
    let totalItems = 0;
    let subtotal = 0;

    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        totalItems += item.quantity;
        subtotal += item.price * item.quantity;
        
        cartItems.innerHTML += `
            <div class="cart-item animation-fade-in">
                <div>
                    <div><strong>${item.name}</strong></div>
                    <div>${item.price.toLocaleString()}đ x ${item.quantity}</div>
                </div>
                <button onclick="removeFromCart(${item.id})" style="background:none; border:none; color:#ee5253; cursor:pointer; font-weight:bold;">Xóa</button>
            </div>
        `;
    }

    if(cartCount) cartCount.textContent = totalItems;
    if(subtotalEl) subtotalEl.textContent = subtotal.toLocaleString();
    const finalTotal = subtotal > 0 ? (subtotal + shippingFee) : 0;
    if(totalPriceEl) totalPriceEl.textContent = finalTotal.toLocaleString();
}

function removeFromCart(id) {
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].id === id) {
            cart[i].quantity--;
            if (cart[i].quantity === 0) { cart.splice(i, 1); }
            break;
        }
    }
    updateCart();
}

function goToCheckout() {
    if (globalShopStatus !== "open") {
        showToast("Hiện tại Xì Sụp Quán đã đóng cửa nghỉ ngơi, bạn không thể đặt đơn!", true);
        return;
    }
    if (cart.length === 0) {
        showToast("Giỏ hàng trống rỗng!", true);
        return;
    }
    if (!currentUser) {
        showToast("Bạn cần đăng ký tài khoản và xác thực OTP trước khi đặt đơn!", true);
        toggleCart();
        switchPage("accountPage");
        return;
    }
    toggleCart();
    switchPage("checkoutPage");
    document.getElementById("orderName").value = currentUser.name;
    document.getElementById("orderPhone").value = currentUser.phone;
}

function placeOrder() {
    if (globalShopStatus !== "open") {
        showToast("Hiện tại Xì Sụp Quán đã đóng cửa nghỉ ngơi, hệ thống dừng tiếp nhận đơn mới!", true);
        switchPage("homePage");
        return;
    }

    if (cart.length === 0) {
        showToast("Giỏ hàng của bạn đang trống!", true);
        switchPage("menuPage");
        return;
    }

    const address = document.getElementById("orderAddress").value.trim();
    if (!address) {
        showToast("Vui lòng điền Địa chỉ giao hàng!", true);
        return;
    }

    showToast("Đang xác thực địa chỉ trên bản đồ vệ tinh OpenStreetMap...");

    const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(address + ", Hanoi, Vietnam");

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                const locationData = data[0];
                const displayName = locationData.display_name.toLowerCase();

                if (displayName.includes("hà nội") || displayName.includes("hanoi")) {
                    let orderItemsData = {};
                    for (let i = 0; i < cart.length; i++) {
                        orderItemsData[i] = cart[i];
                    }

                    database.ref('orders/' + currentUser.phone).set({
                        customerName: currentUser.name,
                        deliveryAddress: locationData.display_name,
                        status: "Chờ duyệt đơn... ⏳",
                        time: new Date().toLocaleTimeString(),
                        orderedItems: orderItemsData
                    });

                    database.ref('users/' + currentUser.phone).update({
                        address: locationData.display_name
                    });

                    showToast("Địa chỉ hợp lệ! Đặt đơn hàng ăn đêm thành công.");
                    cart = [];
                    updateCart();

                    switchPage("trackPage");
                    document.getElementById("trackPhone").value = currentUser.phone;
                    trackOrder();
                } else {
                    showToast("Địa chỉ tồn tại nhưng KHÔNG thuộc khu vực Hà Nội!", true);
                }
            } else {
                showToast("Địa chỉ không tồn tại hoặc hệ thống không thể định vị!", true);
            }
        })
        .catch(error => {
            console.error(error);
            let orderItemsData = {};
            for (let i = 0; i < cart.length; i++) {
                orderItemsData[i] = cart[i];
            }

            database.ref('orders/' + currentUser.phone).set({
                customerName: currentUser.name,
                deliveryAddress: address,
                status: "Chờ duyệt đơn... ⏳",
                time: new Date().toLocaleTimeString(),
                orderedItems: orderItemsData
            });

            database.ref('users/' + currentUser.phone).update({
                address: address
            });

            cart = [];
            updateCart();
            switchPage("trackPage");
            document.getElementById("trackPhone").value = currentUser.phone;
            trackOrder();
        });
}

function trackOrder() {
    const phone = document.getElementById("trackPhone").value;
    const resultBox = document.getElementById("trackResult");
    if(!resultBox) return;
    
    resultBox.style.display = "block";
    resultBox.classList.add("fade-in-element");
    
    database.ref('orders/' + phone).on('value', function(snapshot) {
        const order = snapshot.val();
        if (order) {
            let actionAreaHTML = "";
            
            if (order.status === "Chờ duyệt đơn... ⏳") {
                actionAreaHTML = `<button class="btn-cancel-order" onclick="userCancelOrder('${phone}')">Yêu Cầu Hủy Đơn Hàng</button>`;
            } else if (order.status === "Đang chế biến (Đầu bếp đang làm món)" || order.status === "Đang giao hàng 🚀") {
                actionAreaHTML = `<p style="color:#ee5253; font-size:12px; font-weight:700; text-align:center; margin-top:15px;">Đầu bếp đã làm món hoặc đơn đang đi giao, hệ thống khóa quyền hủy đơn!</p>`;
            } else if (order.status === "Đã hoàn thành đơn ✔") {
                let selectOptionsHTML = "";
                for (let i = 0; i < products.length; i++) {
                    if (products[i]) {
                        selectOptionsHTML += `<option value="${products[i].id}">${products[i].name}</option>`;
                    }
                }
                actionAreaHTML = `
                    <div class="review-input-box scale-up-center">
                        <div style="font-size:12px; color:var(--primary); font-weight:bold; text-transform:uppercase; margin-bottom:10px;">🎉 Thưởng thức ngon miệng! Hãy để lại đánh giá của bạn:</div>
                        <select id="reviewProdId" style="padding:10px; width:100%; margin-bottom:10px; background:#000; color:#fff; border:1px solid var(--border);">
                            ${selectOptionsHTML}
                        </select>
                        <input type="text" id="reviewCommentContent" placeholder="Nhập cảm nhận của bạn về món ăn đêm..." style="margin:0; padding:12px;">
                        <button class="submit-order-btn" onclick="userSubmitProductReview()">Gửi Nhận Xét Đám Mây</button>
                    </div>
                `;
            } else if (order.status.includes("hủy") || order.status.includes("từ chối")) {
                actionAreaHTML = `<p style="color:#ee5253; font-weight:700; text-align:center; display:block;">Đơn hàng đã bị hủy hoặc từ chối, bạn không thể đánh giá món ăn.</p>`;
            }
            
            resultBox.innerHTML = `
                <p><strong>Khách hàng</strong> <span>${order.customerName}</span></p>
                <p><strong>Thời gian đặt</strong> <span>${order.time}</span></p>
                <p><strong>Địa chỉ nhận</strong> <span>${order.deliveryAddress}</span></p>
                <p style="color:var(--primary); font-weight:700; margin-top:10px;"><strong style="color:var(--primary)">Trạng thái</strong> <span>${order.status}</span></p>
                ${actionAreaHTML}
            `;
        } else {
            resultBox.innerHTML = `<p style="color:#ee5253; border:none; text-align:center; display:block;">Không tìm thấy đơn hàng nào hoặc đơn hàng đã xử lý xong.</p>`;
        }
    });
}

function userSubmitProductReview() {
    const prodId = document.getElementById("reviewProdId").value;
    const commentText = document.getElementById("reviewCommentContent").value.trim();

    if (!commentText) {
        showToast("Vui lòng gõ nội dung nhận xét trước khi gửi!", true);
        return;
    }

    const reviewerName = currentUser ? currentUser.name : "Khách ẩn dfanh";

    database.ref('reviews/' + prodId).push().set({
        reviewer: reviewerName,
        comment: commentText,
        timestamp: Date.now()
    });

    showToast("Cảm ơn bạn đã gửi đánh giá! Nhận xét đã được xuất bản lên Thực Đơn.");
    document.getElementById("reviewCommentContent").value = "";
}

function userCancelOrder(phone) {
    database.ref('orders/' + phone).remove();
    showToast("Đã hủy đơn hàng thành công!");
    document.getElementById("trackResult").innerHTML = `<p style="color:#10ac84; border:none; text-align:center; display:block;">Đơn hàng đã được hủy thành công!</p>`;
}
function renderCombos(){

    const container =
        document.getElementById("comboContainer");

    if(!container) return;

    container.innerHTML = "";

    for(let i = 0; i < combos.length; i++){

        const combo = combos[i];

        container.innerHTML += `

        <div class="combo-card">

            <img
                src="${combo.img}"
                class="combo-img"
            >

            <div class="combo-info">

                <h3>${combo.name}</h3>

                <p>${combo.desc}</p>

                <div class="combo-price">
                    ${combo.price.toLocaleString()}đ
                </div>

                <button
                    class="combo-btn"
                    onclick="
                        addComboToCart(
                            '${combo.name}',
                            ${combo.price}
                        )
                    "
                >
                    Thêm Combo
                </button>

            </div>

        </div>
        `;
    }
}
function renderAdminCombos(){

    const container =
        document.getElementById(
            "adminComboManageContainer"
        );

    if(!container) return;

    container.innerHTML = "";

    for(let i = 0; i < combos.length; i++){

        const combo = combos[i];

        container.innerHTML += `

        <div class="admin-product-item">

            <img
                src="${combo.img}"
                style="
                    width:70px;
                    height:70px;
                    object-fit:cover;
                    border-radius:12px;
                "
            >

            <div style="flex:1;">

                <h4 style="margin-bottom:8px;">
                    ${combo.name}
                </h4>

                <p style="
                    color:#aaa;
                    font-size:13px;
                    margin-bottom:8px;
                ">
                    ${combo.desc}
                </p>

                <input
                    type="number"
                    value="${combo.price}"
                    id="comboPrice_${combo.id}"
                >

            </div>

            <div style="
                display:flex;
                flex-direction:column;
                gap:10px;
            ">

                <button
                    onclick="
                        updateComboPrice(
                            '${combo.id}'
                        )
                    "
                    class="submit-order-btn"
                    style="
                        margin:0;
                        padding:10px;
                    "
                >
                    Lưu
                </button>

                <button
                    onclick="
                        deleteCombo(
                            '${combo.id}'
                        )
                    "
                    style="
                        background:#ee5253;
                        color:#fff;
                        border:none;
                        padding:10px;
                        border-radius:10px;
                        cursor:pointer;
                    "
                >
                    Xóa
                </button>

            </div>

        </div>
        `;
    }
}
function updateComboPrice(id){

    const newPrice =
        +document.getElementById(
            "comboPrice_" + id
        ).value;

    database
        .ref("combos/" + id)
        .update({
            price:newPrice
        });

    showToast(
        "Đã cập nhật giá combo!"
    );
}
function deleteCombo(id){

    database
        .ref("combos/" + id)
        .remove();

    showToast(
        "Đã xóa combo!"
    );
}
function addNewCombo(){

    const name =
        document.getElementById("comboName")
        .value
        .trim();

    const price =
        +document.getElementById("comboPrice")
        .value;

    const desc =
        document.getElementById("comboDesc")
        .value
        .trim();

    const img =
        document.getElementById("comboImg")
        .value
        .trim();

    if(!name || !price){

        showToast(
            "Nhập thiếu thông tin!",
            true
        );

        return;
    }

    const id = Date.now();

    database.ref("combos/" + id).set({

        id: id,
        name: name,
        price: price,
        desc: desc,
        img: img

    });

    showToast("Đã thêm combo!");

    document.getElementById("comboName").value = "";
    document.getElementById("comboPrice").value = "";
    document.getElementById("comboDesc").value = "";
    document.getElementById("comboImg").value = "";
}
window.onload = function() {
    initFirebaseRealtime();

    if (window.location.pathname.includes("admin")) {
        initDesktopNotification();
    }
};
function initDesktopNotification() {

    if ("Notification" in window) {

        if (Notification.permission !== "granted") {
            Notification.requestPermission();
        }

        database.ref("orders").on("child_added", function(snapshot) {

            const order = snapshot.val();

            if (!order) return;

            new Notification("🛒 Đơn hàng mới!", {
                body:
                    order.customerName +
                    " vừa đặt đơn tại Xì Sụp Quán",
                icon:
                    "https://cdn-icons-png.flaticon.com/512/3514/3514491.png"
            });

            const sound = new Audio(
                "https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg"
            );

            sound.play();
        });
    }
}
