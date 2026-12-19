(function () {
    'use strict';

    var preferenceKey = 'bepusdt-cashier-lang';
    var russianZones = [
        'Europe/Kaliningrad', 'Europe/Moscow', 'Europe/Kirov', 'Europe/Volgograd',
        'Europe/Astrakhan', 'Europe/Saratov', 'Europe/Ulyanovsk', 'Europe/Samara',
        'Asia/Yekaterinburg', 'Asia/Omsk', 'Asia/Novosibirsk', 'Asia/Novokuznetsk',
        'Asia/Krasnoyarsk', 'Asia/Tomsk', 'Asia/Barnaul', 'Asia/Irkutsk', 'Asia/Chita',
        'Asia/Yakutsk', 'Asia/Khandyga', 'Asia/Vladivostok', 'Asia/Ust-Nera',
        'Asia/Magadan', 'Asia/Sakhalin', 'Asia/Srednekolymsk', 'Asia/Kamchatka', 'Asia/Anadyr',
        'Europe/Minsk', 'Asia/Almaty', 'Asia/Aqtau', 'Asia/Aqtobe', 'Asia/Atyrau',
        'Asia/Oral', 'Asia/Qostanay', 'Asia/Qyzylorda', 'Asia/Bishkek',
        'Asia/Tashkent', 'Asia/Samarkand', 'Asia/Dushanbe'
    ];

    // Only return codes that the active template can actually render.
    function supported(code, available) {
        if (code === 'zh-Hant' && available.indexOf(code) < 0) code = 'zh';
        return available.indexOf(code) >= 0 ? code : '';
    }

    function fromLocale(tag, available, explicit) {
        var parts = String(tag || '').trim().toLowerCase().replace(/_/g, '-').split('-');
        var language = parts.shift();
        var script = parts.length && parts[0].length === 4 ? parts.shift() : '';
        var region = parts[0];
        if (language === 'zh' || language === 'yue' || language === 'cmn') {
            var traditional = script === 'hant' || (!script && (['tw', 'hk', 'mo'].includes(region) || language === 'yue'));
            return supported(traditional ? 'zh-Hant' : 'zh', available);
        }
        if (explicit) {
            if (['tw', 'hk', 'mo'].includes(language)) return supported('zh-Hant', available);
            if (language === 'cn') return 'zh';
        }
        if (['be', 'kk', 'ky', 'uz', 'tg', 'tt', 'ba', 'sah', 'ce'].includes(language)) return 'ru';
        if (['hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or', 'as'].includes(language)) return 'en';
        var match = supported(language, available);
        if (match || explicit) return match;

        if (['ru', 'by', 'kz', 'kg', 'uz', 'tj'].includes(region)) return 'ru';
        if (region === 'cn') return 'zh';
        if (['tw', 'hk', 'mo'].includes(region)) return supported('zh-Hant', available);
        if (region === 'us' || region === 'in') return 'en';
        return '';
    }

    function fromTimeZone(available) {
        var zone;
        try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; }
        catch (e) { return ''; }
        if (russianZones.includes(zone)) return 'ru';
        if (['Asia/Shanghai', 'Asia/Urumqi', 'Asia/Chongqing', 'Asia/Harbin'].includes(zone)) return 'zh';
        if (['Asia/Taipei', 'Asia/Hong_Kong', 'Asia/Macau', 'Asia/Macao'].includes(zone)) return supported('zh-Hant', available);
        var zones = {
            'Asia/Tokyo': 'ja', 'Asia/Seoul': 'ko', 'Europe/Istanbul': 'tr',
            'Asia/Ho_Chi_Minh': 'vi', 'Asia/Saigon': 'vi'
        };
        return supported(zones[zone], available);
    }

    function detect(available) {
        var requested = new URLSearchParams(window.location.search).get('lang');
        var choice = fromLocale(requested, available, true);
        if (choice) return choice;
        try { choice = fromLocale(localStorage.getItem(preferenceKey), available, true); }
        catch (e) { /* Storage may be disabled in embedded checkouts. */ }
        if (choice) return choice;

        var preferences = navigator.languages && navigator.languages.length
            ? navigator.languages : [navigator.language || navigator.userLanguage];
        for (var i = 0; i < preferences.length; i++) {
            choice = fromLocale(preferences[i], available, false);
            if (choice) return choice;
        }
        return fromTimeZone(available) || 'en';
    }

    function remember(code) {
        try { localStorage.setItem(preferenceKey, code); }
        catch (e) { /* The selection still applies to the current page. */ }
    }

    // The payment API returns text instead of a separate error identifier.
    function apiMessage(message, language) {
        if (language !== 'ru' || typeof message !== 'string') return message;
        switch (message) {
            case 'order not found': return 'Заказ не найден';
            case 'update order failed: order expired': return 'Время оплаты истекло';
            case 'error: Invalid order status':
            case 'error: The order status does not allow retrieving the payment method':
            case 'update order failed: order status does not allow payment updates':
                return 'Для этого заказа уже нельзя выбрать способ оплаты';
        }
        if (message.startsWith('UpdateOrder: unsupported payment method: ')) return 'Этот способ оплаты недоступен';
        if (message.startsWith('update order failed: ')) {
            if (/汇率/.test(message)) return 'Не удалось получить курс обмена. Попробуйте позже.';
            if (/钱包地址/.test(message)) return 'Нет доступного адреса для оплаты. Выберите другой способ оплаты.';
        }
        return message;
    }

    window.CheckoutLanguage = { detect: detect, remember: remember, apiMessage: apiMessage };
})();
