#!/usr/bin/env node
/**
 * MDB to JSON Converter (Memory Optimized)
 * 
 * Installation:
 * npm install mdb-reader
 * 
 * Usage:
 * node index.js <input.mdb> [output.json] [--chunk-size=1000]
 */

import MDBReader from 'mdb-reader';
import fs from 'fs';

function processValue(value) {
  if (value instanceof Date) {
    return value.toISOString();
  } else if (Buffer.isBuffer(value)) {
    return value.toString('base64');
  }
  return value;
}

function convertMDBToJSONStreaming(mdbPath, outputPath, chunkSize = 1000) {
  try {
    console.log(`Reading MDB file: ${mdbPath}`);
    const buffer = fs.readFileSync(mdbPath);
    const reader = new MDBReader(buffer);
    
    const tables = reader.getTableNames();
    console.log(`Found ${tables.length} tables: ${tables.join(', ')}`);
    
    // Open write stream
    const writeStream = fs.createWriteStream(outputPath, { encoding: 'utf8' });
    writeStream.write('{\n');
    
    let firstTable = true;
    
    tables.forEach(tableName => {
      console.log(`\nProcessing table: ${tableName}`);
      
      try {
        const table = reader.getTable(tableName);
        
        if (!firstTable) {
          writeStream.write(',\n');
        }
        firstTable = false;
        
        // Write table name
        writeStream.write(`  ${JSON.stringify(tableName)}: [\n`);
        
        let processedRows = 0;
        let firstRow = true;
        let offset = 0;
        let hasMoreData = true;
        
        // Process in chunks
        while (hasMoreData) {
          const chunk = table.getData({ rowOffset: offset, rowLimit: chunkSize });
          
          if (!chunk || chunk.length === 0) {
            hasMoreData = false;
            break;
          }
          
          // Process and write each row in the chunk
          chunk.forEach(row => {
            const processedRow = {};
            for (const [key, value] of Object.entries(row)) {
              processedRow[key] = processValue(value);
            }
            
            if (!firstRow) {
              writeStream.write(',\n');
            }
            firstRow = false;
            writeStream.write(`    ${JSON.stringify(processedRow)}`);
            processedRows++;
          });
          
          process.stdout.write(`\r  Processed: ${processedRows} rows`);
          
          offset += chunkSize;
          
          // If we got less than chunkSize, we're done
          if (chunk.length < chunkSize) {
            hasMoreData = false;
          }
        }
        
        console.log(`\n  Total: ${processedRows} rows exported`);
        writeStream.write('\n  ]');
        
      } catch (err) {
        console.error(`  Error processing table ${tableName}: ${err.message}`);
        console.error(err.stack);
        writeStream.write('[]');
      }
    });
    
    writeStream.write('\n}\n');
    
    // Ensure file is written properly
    return new Promise((resolve) => {
      writeStream.end(() => {
        console.log(`\n✓ Success! Converted to: ${outputPath}`);
        console.log(`File size: ${fs.statSync(outputPath).size} bytes`);
        resolve(true);
      });
    });
    
  } catch (error) {
    console.error(`✗ Error: ${error.message}`);
    console.error(error.stack);
    return false;
  }
}

function convertMDBToJSONSimple(mdbPath, outputPath) {
  try {
    console.log(`Reading MDB file: ${mdbPath}`);
    const buffer = fs.readFileSync(mdbPath);
    const reader = new MDBReader(buffer);
    
    const tables = reader.getTableNames();
    console.log(`Found ${tables.length} tables`);
    
    const dbData = {};
    
    tables.forEach(tableName => {
      console.log(`Processing table: ${tableName}`);
      
      try {
        const table = reader.getTable(tableName);
        const tableData = table.getData();
        
        const processedData = tableData.map(row => {
          const processedRow = {};
          for (const [key, value] of Object.entries(row)) {
            processedRow[key] = processValue(value);
          }
          return processedRow;
        });
        
        dbData[tableName] = processedData;
        console.log(`  Exported ${processedData.length} rows`);
      } catch (err) {
        console.error(`  Error: ${err.message}`);
        dbData[tableName] = [];
      }
    });
    
    fs.writeFileSync(outputPath, JSON.stringify(dbData, null, 2), 'utf8');
    console.log(`\n✓ Success! Converted to: ${outputPath}`);
    return true;
    
  } catch (error) {
    console.error(`✗ Error: ${error.message}`);
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 1 || args.includes('--help')) {
    console.log('MDB to JSON Converter (Memory Optimized)\n');
    console.log('Usage:');
    console.log('  node index.js <input.mdb> [output.json] [options]\n');
    console.log('Options:');
    console.log('  --streaming          Use streaming mode for large files (default)');
    console.log('  --simple             Load entire file into memory (fast but uses more RAM)');
    console.log('  --chunk-size=N       Process N rows at a time (default: 1000)\n');
    console.log('Examples:');
    console.log('  node index.js database.mdb');
    console.log('  node index.js database.mdb output.json --chunk-size=500');
    console.log('  node index.js small.mdb --simple');
    process.exit(0);
  }
  
  const mdbPath = args.find(arg => !arg.startsWith('--'));
  const outputPath = args[1] && !args[1].startsWith('--') 
    ? args[1] 
    : mdbPath.replace(/\.mdb$/i, '.json');
  
  const useSimple = args.includes('--simple');
  const chunkSizeArg = args.find(arg => arg.startsWith('--chunk-size='));
  const chunkSize = chunkSizeArg ? parseInt(chunkSizeArg.split('=')[1]) : 1000;
  
  if (!fs.existsSync(mdbPath)) {
    console.error(`✗ Error: File not found: ${mdbPath}`);
    process.exit(1);
  }
  
  console.log(`Mode: ${useSimple ? 'Simple (in-memory)' : 'Streaming (memory-efficient)'}`);
  if (!useSimple) {
    console.log(`Chunk size: ${chunkSize} rows\n`);
  }
  
  const success = useSimple 
    ? convertMDBToJSONSimple(mdbPath, outputPath)
    : await convertMDBToJSONStreaming(mdbPath, outputPath, chunkSize);
  
  process.exit(success ? 0 : 1);
}

// Run the main function
main();

export { convertMDBToJSONStreaming, convertMDBToJSONSimple };