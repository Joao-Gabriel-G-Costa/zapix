document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('pixForm');
    const qrContainer = document.getElementById('qrContainer');
    const keyTypeSelect = document.getElementById('keyType');
    const pixKeyInput = document.getElementById('pixKey');

    // Update placeholder based on key type
    keyTypeSelect.addEventListener('change', function() {
        const type = this.value;
        let placeholder = '';
        switch(type) {
            case 'CPF': placeholder = '000.000.000-00'; break;
            case 'CNPJ': placeholder = '00.000.000/0000-00'; break;
            case 'PHONE': placeholder = '+55 11 99999-9999'; break;
            case 'EMAIL': placeholder = 'exemplo@email.com'; break;
            case 'RANDOM': placeholder = 'Chave aleatória'; break;
        }
        pixKeyInput.placeholder = placeholder;
    });

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        generatePixQR();
    });

    function generatePixQR() {
        const keyType = keyTypeSelect.value;
        const pixKey = pixKeyInput.value.trim();
        const merchantName = document.getElementById('merchantName').value.trim();
        const merchantCity = document.getElementById('merchantCity').value.trim();
        const amount = parseFloat(document.getElementById('amount').value) || 0;
        const description = document.getElementById('description').value.trim();

        // Basic validation
        if (!pixKey) {
            alert('Chave Pix é obrigatória!');
            return;
        }
        if (!merchantName || !merchantCity) {
            alert('Nome do receptor e cidade são obrigatórios!');
            return;
        }

        // Build Pix Payload
        let payload = '';

        // 00: Payload Format Indicator
        payload += '000201'; // Static

        // 01: Point of Initiation Method
        payload += '010212'; // Dynamic QR

        // 26: Merchant Account Information
        let merchantInfo = '2601' + '00' + 'br.gov.bcb.pix' + '01' + padLeft(keyType.length.toString(), 2) + keyType;
        merchantInfo += '02' + padLeft(pixKey.length.toString(), 2) + pixKey;
        payload += padLeft(merchantInfo.length.toString(), 2) + merchantInfo;

        // 52: Merchant Category Code
        payload += '52040000';

        // 53: Transaction Currency (986 = BRL)
        payload += '5303986';

        // 54: Transaction Amount
        if (amount > 0) {
            const amountStr = amount.toFixed(2).replace('.', '');
            payload += '54' + padLeft(amountStr.length.toString(), 2) + amountStr;
        }

        // 58: Country Code
        payload += '5802BR';

        // 59: Merchant Name
        payload += '59' + padLeft(merchantName.length.toString(), 2) + merchantName;

        // 60: Merchant City
        payload += '60' + padLeft(merchantCity.length.toString(), 2) + merchantCity;

        // 62: Additional Data Field Template (for description if present)
        if (description) {
            const addData = '05' + padLeft(description.length.toString(), 2) + description;
            payload += '62' + padLeft(addData.length.toString(), 2) + addData;
        }

        // 63: CRC16
        const crc = calculateCRC16(payload);
        payload += '6304' + crc;

        // Generate QR Code
        qrContainer.innerHTML = '<canvas id="qrCode"></canvas>';
        QRCode.toCanvas(document.getElementById('qrCode'), payload, { width: 256 }, function(error) {
            if (error) {
                console.error(error);
                qrContainer.innerHTML = '<p>Erro ao gerar QR Code!</p>';
            } else {
                qrContainer.innerHTML += '<p>QR Code gerado! Escaneie para pagar via Pix.</p>';
                // Optional: Add download link
                const link = document.createElement('a');
                link.href = payload;
                link.download = 'pix-qr.png';
                link.textContent = 'Baixar QR Code';
                qrContainer.appendChild(link);
            }
        });
    }

    function padLeft(str, max) {
        return str.length < max ? (Array(max - str.length + 1).join('0') + str) : str;
    }

    function calculateCRC16(payload) {
        let crc = 0xFFFF;
        for (let i = 0; i < payload.length; i++) {
            crc ^= payload.charCodeAt(i) << 8;
            for (let j = 0; j < 8; j++) {
                if (crc & 0x8000) {
                    crc = (crc << 1) ^ 0x1021; // CRC-16-CCITT polynomial
                } else {
                    crc = crc << 1;
                }
                crc &= 0xFFFF;
            }
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
    }
});