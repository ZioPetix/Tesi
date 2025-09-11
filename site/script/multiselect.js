const searchInput = document.querySelector('.multiselect input[type="text"]');
let uncheckedList = document.querySelector('.multiselect-items.unchecked');
let checkedList = document.querySelector('.multiselect-items.checked');

let uncheckedItems = uncheckedList.querySelectorAll('.multiselect-item');
let checkedItems = checkedList.querySelectorAll('.multiselect-item');

//listener che mostra solo gli utenti che combaciano con i valori inseriti nella barra di ricerca
searchInput.addEventListener('input', () => {
    const filter = searchInput.value.toLowerCase();

    uncheckedItems.forEach(item => {
        const label = item.querySelector('label').textContent.toLowerCase();
        if (label.includes(filter)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
});

//formattazione unchecked al caricamento, e listener per trasferire
//gli elementi checked all'interno della sezione checked
function uncheckedUpdate() {
    uncheckedList = document.querySelector('.multiselect-items.unchecked');
    uncheckedItems = uncheckedList.querySelectorAll('.multiselect-item');
    uncheckedItems.forEach(item => {
        item.style.color="black";
        item = item.querySelector('div');
        item.checked = false;
        if (item.classList.contains("notActive")) {
            item.classList.replace("notActive", "isActive");
            item.addEventListener('click', function () {
                newItemParentNode = item.parentNode.cloneNode(true);
                newItem = newItemParentNode.querySelector('div');
                newItem.classList.replace("isActive", "notActive");
                uncheckedList.removeChild(item.parentNode);
                checkedList.appendChild(newItemParentNode);
                checkedUpdate();
            });
        }

    });

}

////formattazione checked al caricamento, e listener per trasferire
//gli elementi unchecked all'interno della sezione unchecked
function checkedUpdate() {
    checkedList = document.querySelector('.multiselect-items.checked');
    checkedItems = checkedList.querySelectorAll('.multiselect-item');
    checkedItems.forEach(item => {
        item.style.color="green";
        item = item.querySelector('div');
        item.checked = true;
        if (item.classList.contains("notActive")) {
            item.classList.replace("notActive", "isActive");
            item.addEventListener('click', function () {
                newItemParentNode = item.parentNode.cloneNode(true);
                newItem = newItemParentNode.querySelector('div');
                newItem.classList.replace("isActive", "notActive");
                checkedList.removeChild(item.parentNode);
                uncheckedList.appendChild(newItemParentNode);
                uncheckedUpdate();
            });
        }
    });

}
