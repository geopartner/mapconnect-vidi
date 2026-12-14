var ExcelJS = require('exceljs');
var path = require('path');
var fs = require('fs').promises;


class ExcelGenerator {
  constructor(data) {
    this.data = data;
    this.workbook = new ExcelJS.Workbook();
  }

  async loadTemplate() {
    const templatePath = path.resolve(__dirname, 'template/boddum.xlsx');
    const templateBuffer = await fs.readFile(templatePath);
    await this.workbook.xlsx.load(templateBuffer);
  }

  fillData() {

    try {
      const sheetForside = this.workbook.getWorksheet('Forside');
      const sheetSamle = this.workbook.getWorksheet('Samleside');

      const sheetSpildevand = this.workbook.getWorksheet('SP');
      const sheetRegnVand = this.workbook.getWorksheet('RV');
      const sheetDraen = this.workbook.getWorksheet('Dræn');
      const sheetEnhed = this.workbook.getWorksheet('Enhed');
      const sheetBroend = this.workbook.getWorksheet('Brønde');

      this.assignForside(sheetForside, this.data);
     

      const transferSPRowIndex = this.assignSpildevand(sheetSpildevand, this.data);
      const transferRVRowIndex = this.assignRegnvand(sheetRegnVand, this.data);
      const transferDRRowIndex = this.assignDraen(sheetDraen, this.data);
      const transferBroendRowIndex =this.assignBroend (sheetBroend, this.data);
     
      this.assignSamle(
        sheetSamle, 
        this.data,
        transferSPRowIndex,
        transferRVRowIndex, 
        transferDRRowIndex,
        transferBroendRowIndex);

      this.assignEnhed(sheetEnhed, this.data);

    } catch (error) {
      console.error('Error filling data:', error);
      throw error; // Re-throw the error to be handled by the caller
    }
  }

  assignExcelCell(sheet, cell, value) {
    const v = value ? value.toString() : '';
    const targetCell = sheet.getCell(cell);
    targetCell.value = v;
  }

  assignExcelCellBold(sheet, cell, boldText, value) {
    const v = value ? value.toString() : '';
    const targetCell = sheet.getCell(cell);
    targetCell.value = {
      richText: [
        { text: boldText, font: { bold: true } },
        { text: value }
      ]
    };
  }

  assignExcelCellBoldOnly(sheet, cell, value) {
    const v = value ? value.toString() : '';
    const targetCell = sheet.getCell(cell);
    targetCell.value = {
      richText: [
        { text: v, font: { bold: true } }
      ]
    };
  }

  getFormattedDate(dateToFormat) {
    if (!dateToFormat) {
      return '';
    }
    const [year, month, day] = dateToFormat.split('-');
    return `${parseInt(day).toString().padStart(2, "0")}.${parseInt(month).toString().padStart(2, "0")}.${year}`;
  }

  
  getRevision(projekt) {
    const formattedDate = this.getFormattedDate(projekt.underprojektediteret);
    if (projekt && projekt.underprojektrevision) {
      const padded = projekt.underprojektrevision.padStart(3, "0");
      return `${formattedDate} - ${padded}`;
    }
    return `${formattedDate}`;
  }

  getAfdelingName(projekt) {
    return projekt && projekt.afdeling  ? projekt.afdeling  : '';
  }

  assignGenerel(sheet, projekt) {
    if (!sheet) return;
    const formattedDate = this.getFormattedDate(projekt.editeret);
    const revName = "Rev.dato-nr: ";
    const revision = this.getRevision(projekt)
    this.assignExcelCell(sheet, 'A1', projekt.kundeNavn);
    this.assignExcelCellBoldOnly(sheet, 'A5', projekt?.navn.toUpperCase());
    this.assignExcelCellBold(sheet, 'R1', 'Afd.', this.getAfdelingName(projekt));
    this.assignExcelCellBold(sheet, 'R2', 'Dato: ', formattedDate);
    this.assignExcelCellBold(sheet, 'R3', revName, revision);
  }

   assignGenerelBroend(sheet, projekt) {
    if (!sheet) return;
    const formattedDate = this.getFormattedDate(projekt.editeret);
    const revName = "Rev.dato-nr: ";
    const revision = this.getRevision(projekt)
    this.assignExcelCell(sheet, 'A1', projekt.kundeNavn);
    this.assignExcelCellBoldOnly(sheet, 'A5', projekt?.navn.toUpperCase());
    this.assignExcelCellBold(sheet, 'N1', 'Afd.', this.getAfdelingName(projekt));
    this.assignExcelCellBold(sheet, 'R2', 'Dato: ', formattedDate);
    this.assignExcelCellBold(sheet, 'R3', revName, revision);
  }

  assignGenerelFront(sheet, projekt) {
    if (!sheet) return;
    const formattedDate = this.getFormattedDate(projekt.editeret);
    const revName = "Rev.dato-nr: ";
    const revision = this.getRevision(projekt)
    this.assignExcelCell(sheet, 'A1', projekt.kundeNavn);
    this.assignExcelCellBold(sheet, 'D1', 'Afd.', this.getAfdelingName(projekt));
    this.assignExcelCellBold(sheet, 'D2', 'Dato: ', formattedDate);
    this.assignExcelCellBold(sheet, 'D3', revName, revision);
  }

  insertRowsToSheet(sheet, rows, startRowIndex, colFormulaIndex) {
    if (!sheet || !rows || rows.length === 0) return 0;
  
    for (let i = 0; i < rows.length; i++) {
      const newRowIndex = startRowIndex + i;
       sheet.spliceRows(newRowIndex, 0, rows[i]);
      const newRow = sheet.getRow(newRowIndex);
    

      const cell = newRow.getCell(colFormulaIndex);
      const newFormula = `=SUM(P${newRowIndex}*Q${newRowIndex})`;
      cell.value = {
        formula: newFormula,
        result: null // Result will be calculated by Excel
      };

      console.warn(`Splice row, index ${newRowIndex},  formula: ${newFormula}`);
      newRow.commit();
    }

    const emptyRow = sheet.getRow(startRowIndex + rows.length)
    const emptyRowCell = emptyRow.getCell(colFormulaIndex);
    emptyRowCell.value = null;
    emptyRow.commit();

    // Add a sum row at the end
    const sumRowIndex = startRowIndex + rows.length + 1;
    const sumRow = sheet.getRow(sumRowIndex);
    const sumFormula = `=SUM(R${startRowIndex}:R${sumRowIndex - 1})`;
    const sumCell = sumRow.getCell(colFormulaIndex);
    sumCell.value = {
      formula: sumFormula,
      result: null // Result will be calculated by Excel
    };
    sumRow.commit();

    // add transformation to the last row
    const tranferRowIndex = sumRowIndex + 3;
    const tranferRow = sheet.getRow(tranferRowIndex);
    const transferCell = tranferRow.getCell(colFormulaIndex);
    transferCell.value = {
      formula: `=R${sumRowIndex}`,
      result: null // Result will be calculated by Excel
    };
    tranferRow.commit();
    return tranferRowIndex;
  }

  getBroendRows(projekt) {
    if (!projekt || !projekt.rowsNode) return [];
    // console.log('Brønd input data:', JSON.stringify(projekt.rowsNode));
    const rows = projekt.rowsNode
      .map(row => {

        return [
          '',  // tom første kolonne
          row['Brønd'] || null,
          row['System'] || null,
          row['Kategori'] || null,
          row['Type'] || null,
          row['Dimension'] || null,
          row['Materiale'] || null,
          row['Dybde'] || null,
          null,
          row['Metode'] || null,
          null,
          row['Terræn'] || null,
          null,
          row['Bemærkning'] || null
        ];
      });
      // console.log('Brønd result data:', JSON.stringify(rows));

    return rows;
  }

  getDataSystemRows(projekt, system) {
    const rows = projekt.rows
      .filter(row => row['System'] === system)
      .map(row => {
        const fysiskIndeks = row['Fysisk indeks'] === '-99.00' ? null : row['Fysisk indeks'];
        const kategori = row['Kategori'] === 'Hovedledning' ? 'HL' : 'SL';

        return [
          '',  // tom første kolonne
          row['Opstr.'] || null,
          row['Dybde opstr'] || null,
          row['Nedstr.'] || null,
          row['Dybde nedstr.'] || null,
          row['System'] || null,
          kategori,
          row['Materiale'] || null,
          row['Rør diameter'] || null,
          row['Længde'] || null,
          fysiskIndeks,
          row['Metode'] || null,
          row['Terræn'] || null,
          row['Antal stik'] || null,
          row['Bemærkning'] || null,
          null,
          null,
          null
        ];
      });

    return rows;
  }

  assignForside(sheet, projekt) {
    if (!sheet) return;
    this.assignGenerelFront(sheet, projekt);
    this.assignExcelCell(sheet, 'B5', projekt.bygherrenavn);
    this.assignExcelCell(sheet, 'B6', projekt.bygherreafdeling);
    this.assignExcelCell(sheet, 'B7', projekt.bygherreadresse);
    this.assignExcelCell(sheet, 'B8', projekt.bygherrepostnr);

    this.assignExcelCell(sheet, 'B10', projekt.projektnavn);
    this.assignExcelCell(sheet, 'B11', projekt.projektadresse);
    this.assignExcelCell(sheet, 'B12', projekt.projektpostnr);

    if (projekt.udbyderData && projekt.udbyderData.firmanavn2) {
      this.assignExcelCellBoldOnly(sheet, 'B17', projekt.udbyderData?.firmanavn);
      this.assignExcelCell(sheet, 'B18', projekt.udbyderData?.firmanavn2);
      this.assignExcelCell(sheet, 'B19', projekt.udbyderData?.adresse);
      this.assignExcelCell(sheet, 'B20', projekt.udbyderData?.postnr);  
    }

    if (projekt.udbyderData && !projekt.udbyderData.firmanavn2) {
      this.assignExcelCellBoldOnly(sheet, 'B17', projekt.udbyderData?.firmanavn);
      this.assignExcelCell(sheet, 'B18', projekt.udbyderData?.adresse);
      this.assignExcelCell(sheet, 'B19', projekt.udbyderData?.postnr);  
      this.assignExcelCell(sheet, 'B20', '');
    }

    if (!projekt.udbyderData ) {
      this.assignExcelCell(sheet, 'B17', '');
      this.assignExcelCell(sheet, 'B18', '');
      this.assignExcelCell(sheet, 'B19', '');  
      this.assignExcelCell(sheet, 'B20', '');
    }

  }

  assignSamle(sheet, 
              projekt, 
              transferSPRowIndex, 
              transferRVRowIndex, 
              transferDRRowIndex,
              transferBroendRowIndex) {
    if (!sheet) return;
    const targetColIndex = 4;
    this.assignGenerelFront(sheet, projekt);
    if (transferSPRowIndex) {
      const row9 = sheet.getRow(9);
      const cellSP = row9.getCell(targetColIndex);
      const refFormulaSP = `=SP!R${transferSPRowIndex}`;
      cellSP.value = {
        formula: refFormulaSP,
        result: null
      };
      cellSP.numFmt = '"DKK" #,##0.00';
      row9.commit();
    }

    if (transferRVRowIndex) {

      const row11 = sheet.getRow(11);
      const cellRV = row11.getCell(targetColIndex);
      const refFormulaRV = `=RV!R${transferRVRowIndex}`;
      cellRV.value = {
        formula: refFormulaRV,
        result: null
      };
      cellRV.numFmt = '"DKK" #,##0.00';
      row11.commit();
    }

    if (transferDRRowIndex) {
      const row13 = sheet.getRow(13);
      const cellDR = row13.getCell(targetColIndex);
      const refFormulaDR = `='Dræn'!R${transferDRRowIndex}`;
      cellDR.value = {
        formula: refFormulaDR,
        result: null
      };
      cellDR.numFmt = '"DKK" #,##0.00';
      row13.commit();
    }
    
    if (transferBroendRowIndex > 0) {
      const row15 = sheet.getRow(15);
      const cellBroend = row15.getCell(targetColIndex);
      const refFormulaBroend = `=Brønde!R${transferBroendRowIndex}`;
      cellBroend.value = {
        formula: refFormulaBroend,
        result: null
      };
      cellBroend.numFmt = '"DKK" #,##0.00';
      row15.commit();
    } 
  }

  assignEnhed(sheet, projekt) {
    if (!sheet) return;
    this.assignGenerel(sheet, projekt);
  }

  assignSpildevand(sheet, projekt) {
    if (!sheet) return;
    this.assignGenerel(sheet, projekt);
    const rows = this.getDataSystemRows(projekt, 'Spildevand');
    const rowFaelles = this.getDataSystemRows(projekt, 'Fælles');
    if (rowFaelles && rowFaelles.length > 0) {
      rows.push(...rowFaelles);
    }
    return this.insertRowsToSheet(sheet, rows, 9 , 18);
  }

  assignRegnvand(sheet, projekt) {
    if (!sheet) return;
    this.assignGenerel(sheet, projekt);
    const rows = this.getDataSystemRows(projekt, 'Regnvand');
    return this.insertRowsToSheet(sheet, rows, 9 , 18);
  }

  assignDraen(sheet, projekt) {
    if (!sheet) return;
    this.assignGenerel(sheet, projekt);
    const rows = this.getDataSystemRows(projekt, 'Dræn');
    return this.insertRowsToSheet(sheet, rows, 9 , 18);
  }
  
  assignBroend(sheet, projekt) {
    if (!sheet) return -1;
    this.assignGenerelBroend(sheet, projekt);
    const rows = this.getBroendRows(projekt);
    return this.insertRowsToSheet(sheet, rows, 9, 18);
  } 
  


  async generateBuffer() {
    try {
      await this.loadTemplate();
      this.fillData();
      return await this.workbook.xlsx.writeBuffer();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Excel generation failed:', message);
      throw new Error(`Excel generation failed: ${message}`);
    }
  }
}

module.exports = ExcelGenerator;
