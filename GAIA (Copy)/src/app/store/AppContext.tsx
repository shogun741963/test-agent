import React, { createContext, useContext, useState, ReactNode } from 'react';

export type SourceType = 'oracle' | 'mysql' | 'postgresql' | 'csv' | 'parquet' | 'json' | 'excel' | 's3' | 'xml';
export type TargetType = 'spark-delta' | 'spark-parquet' | 'hdfs' | 's3' | 'bigquery' | 'hive';
export type PipelineStatus = 'success' | 'running' | 'failed' | 'pending' | 'draft';
export type SourceStatus = 'connected' | 'disconnected' | 'testing';

export interface RegisteredUser {
  id: string;
  username: string;
  password: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface SharedUser {
  userId: string;
  email: string;
  name: string;
}

export interface PipelineRun {
  id: string;
  startTime: string;
  endTime: string | null;
  status: 'success' | 'running' | 'failed';
  logs: string[];
  recordsProcessed: number | null;
  duration: string | null;
}

export interface Pipeline {
  id: string;
  name: string;
  description: string;
  status: PipelineStatus;
  sourceType: SourceType;
  targetType: TargetType;
  sourceName: string;
  targetPath: string;
  createdAt: string;
  updatedAt: string;
  lastRunAt: string | null;
  code: string;
  runs: PipelineRun[];
  tags: string[];
  flowType: 'new' | 'existing';
}

export interface Source {
  id: string;
  name: string;
  type: SourceType;
  host?: string;
  port?: number;
  database?: string;
  schema?: string;
  username?: string;
  filePath?: string;
  status: SourceStatus;
  createdAt: string;
  lastTestedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  pipelines: Pipeline[];
  sources: Source[];
  sharedWith: SharedUser[];
}

interface AppContextType {
  isAuthenticated: boolean;
  currentUser: RegisteredUser | null;
  user: { name: string; email: string; role: string } | null;
  projects: Project[];
  login: (username: string, password: string) => boolean;
  logout: () => void;
  register: (data: Omit<RegisteredUser, 'id' | 'role'>) => { success: boolean; error?: string };
  forgotPassword: (email: string) => boolean;
  lookupUserByEmail: (email: string) => RegisteredUser | null;
  shareProject: (projectId: string, email: string) => 'ok' | 'not-found' | 'already-shared' | 'self';
  unshareProject: (projectId: string, userId: string) => void;
  getProject: (id: string) => Project | undefined;
  createProject: (data: { name: string; description: string; color: string }) => Project;
  deleteProject: (id: string) => void;
  createPipeline: (projectId: string, data: Omit<Pipeline, 'id' | 'status' | 'runs' | 'createdAt' | 'updatedAt' | 'lastRunAt'>, initialStatus?: PipelineStatus) => Pipeline | null;
  updatePipeline: (projectId: string, pipelineId: string, data: Partial<Omit<Pipeline, 'id' | 'runs' | 'createdAt'>>) => void;
  deletePipeline: (projectId: string, pipelineId: string) => void;
  updatePipelineRun: (projectId: string, pipelineId: string, run: PipelineRun) => void;
  updatePipelineStatus: (projectId: string, pipelineId: string, status: PipelineStatus, lastRunAt?: string) => void;
  saveSource: (projectId: string, data: Omit<Source, 'id' | 'createdAt' | 'lastTestedAt' | 'status'>) => Source | null;
  deleteSource: (projectId: string, sourceId: string) => void;
}

// ─── Mock Users ───────────────────────────────────────────────────────────────
const INITIAL_USERS: RegisteredUser[] = [
  { id: 'user-001', username: 'admin', password: 'admin123', email: 'admin@pipelinehub.io', firstName: 'Admin', lastName: 'User', role: 'Data Engineer' },
  { id: 'user-002', username: 'sarah.chen', password: 'pass1234', email: 'sarah.chen@company.io', firstName: 'Sarah', lastName: 'Chen', role: 'Data Analyst' },
  { id: 'user-003', username: 'james.park', password: 'pass1234', email: 'james.park@company.io', firstName: 'James', lastName: 'Park', role: 'Data Engineer' },
];

// ─── Spark Code Templates ─────────────────────────────────────────────────────
const CUSTOMER_ETL_CODE = `from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import StringType

spark = SparkSession.builder \\
    .appName("CustomerDataETL") \\
    .config("spark.jars", "ojdbc8.jar") \\
    .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension") \\
    .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog") \\
    .getOrCreate()

oracle_url = "jdbc:oracle:thin:@//oracle-prod.internal:1521/ORCL"
oracle_props = {
    "user": "etl_user",
    "password": "\${ORACLE_PROD_PASSWORD}",
    "driver": "oracle.jdbc.OracleDriver",
    "fetchsize": "10000",
    "sessionInitStatement": "ALTER SESSION SET CURRENT_SCHEMA = CRM"
}

df_raw = spark.read.jdbc(url=oracle_url, table="CRM.CUSTOMERS", properties=oracle_props)
print(f"Raw records from Oracle: {df_raw.count()}")

df_transformed = df_raw \\
    .filter(F.col("STATUS") == "ACTIVE") \\
    .withColumnRenamed("CUST_ID", "customer_id") \\
    .withColumnRenamed("CUST_NM", "customer_name") \\
    .withColumn("email", F.lower(F.col("EMAIL_ADDR"))) \\
    .withColumn("phone", F.regexp_replace(F.col("PHONE_NO"), "[^0-9]", "")) \\
    .withColumn("load_date", F.current_date()) \\
    .withColumn("created_year", F.year(F.col("CREATED_DT"))) \\
    .withColumn("age_bucket",
        F.when(F.col("AGE") < 25, "18-24")
         .when(F.col("AGE") < 35, "25-34")
         .when(F.col("AGE") < 45, "35-44")
         .otherwise("45+")) \\
    .dropDuplicates(["customer_id"]) \\
    .select("customer_id", "customer_name", "email", "phone", "age_bucket", "created_year", "load_date")

output_path = "/data/delta/dwh/customers"
df_transformed.write.format("delta").mode("overwrite").partitionBy("created_year").option("overwriteSchema", "true").save(output_path)
print(f"Records written to Delta Lake: {df_transformed.count()}")
spark.stop()`;

const SALES_SUMMARY_CODE = `from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from datetime import datetime, timedelta

spark = SparkSession.builder \\
    .appName("DailySalesSummary") \\
    .config("spark.hadoop.fs.s3a.access.key", "\${AWS_ACCESS_KEY}") \\
    .config("spark.hadoop.fs.s3a.secret.key", "\${AWS_SECRET_KEY}") \\
    .getOrCreate()

yesterday = (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")
mysql_url = "jdbc:mysql://mysql-prod.internal:3306/sales_db"
mysql_props = {"user": "analytics_ro", "password": "\${MYSQL_ANALYTICS_PASSWORD}", "driver": "com.mysql.cj.jdbc.Driver"}

df_sales = spark.read.jdbc(url=mysql_url, table=f"(SELECT * FROM sales_transactions WHERE DATE(created_at) = '{yesterday}') t", properties=mysql_props)

df_summary = df_sales \\
    .groupBy("region", "product_category", "sales_channel") \\
    .agg(F.sum("amount").alias("total_revenue"), F.count("transaction_id").alias("transaction_count")) \\
    .withColumn("transaction_date", F.lit(yesterday))

s3_path = f"s3a://company-data-lake/sales/daily-summary/date={yesterday}/"
df_summary.write.format("parquet").mode("overwrite").save(s3_path)
print(f"Summary written to: {s3_path}")
spark.stop()`;

const PRODUCT_SYNC_CODE = `from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = SparkSession.builder.appName("ProductCatalogSync").config("spark.jars", "ojdbc8.jar").getOrCreate()

oracle_url = "jdbc:oracle:thin:@//oracle-erp.internal:1521/ERP"
oracle_props = {"user": "erp_reader", "password": "\${ORACLE_ERP_PASSWORD}", "driver": "oracle.jdbc.OracleDriver"}

df_products = spark.read.jdbc(url=oracle_url, table="ERP.PRODUCT_MASTER", properties=oracle_props)
df_categories = spark.read.jdbc(url=oracle_url, table="ERP.PRODUCT_CATEGORIES", properties=oracle_props)

df_catalog = df_products \\
    .join(df_categories, df_products["CATEGORY_ID"] == df_categories["CAT_ID"], "left") \\
    .filter(F.col("ACTIVE_FLAG") == "Y") \\
    .withColumn("product_id", F.col("PROD_ID").cast("string")) \\
    .withColumn("product_name", F.trim(F.col("PROD_NM"))) \\
    .withColumn("sync_timestamp", F.current_timestamp())

df_catalog.write.format("parquet").mode("overwrite").save("hdfs://namenode:9000/data/products/catalog/")
print(f"Products synced: {df_catalog.count()}")
spark.stop()`;

const MOCK_PROJECTS: Project[] = [
  {
    id: 'proj-001',
    name: 'DWH Migration',
    description: 'Migrate data warehouse from Oracle Informatica to Apache Spark Delta Lake',
    color: '#3b82f6',
    createdAt: '2025-03-10T08:00:00Z',
    sharedWith: [
      { userId: 'user-002', email: 'sarah.chen@company.io', name: 'Sarah Chen' },
    ],
    sources: [
      { id: 'src-001', name: 'Oracle PROD', type: 'oracle', host: 'oracle-prod.internal', port: 1521, database: 'ORCL', schema: 'CRM', username: 'etl_user', status: 'connected', createdAt: '2025-03-10T09:00:00Z', lastTestedAt: '2025-04-23T10:30:00Z' },
      { id: 'src-002', name: 'Oracle UAT', type: 'oracle', host: 'oracle-uat.internal', port: 1521, database: 'UATDB', schema: 'CRM', username: 'etl_user', status: 'connected', createdAt: '2025-03-12T11:00:00Z', lastTestedAt: '2025-04-22T14:00:00Z' },
    ],
    pipelines: [
      { id: 'pipe-001', name: 'Customer Data ETL', description: 'Extract customer data from Oracle CRM and load to Delta Lake', status: 'success', sourceType: 'oracle', targetType: 'spark-delta', sourceName: 'Oracle PROD (CRM.CUSTOMERS)', targetPath: '/data/delta/dwh/customers', createdAt: '2025-03-15T10:00:00Z', updatedAt: '2025-04-24T08:00:00Z', lastRunAt: '2025-04-24T06:30:00Z', code: CUSTOMER_ETL_CODE, tags: ['customer', 'etl', 'delta-lake'], flowType: 'new', runs: [{ id: 'run-001', startTime: '2025-04-24T06:30:00Z', endTime: '2025-04-24T06:33:12Z', status: 'success', logs: ['[06:30:00] SparkSession initialized', '[06:30:02] Connecting to Oracle PROD...', '[06:30:05] Connected successfully', '[06:30:06] Reading CRM.CUSTOMERS table...', '[06:31:20] Raw records from Oracle: 1,248,392', '[06:31:21] Applying transformations...', '[06:32:10] Transformations complete', '[06:32:11] Writing to Delta Lake: /data/delta/dwh/customers', '[06:33:10] Records written to Delta Lake: 1,243,188', '[06:33:12] Pipeline completed successfully ✓'], recordsProcessed: 1243188, duration: '3m 12s' }, { id: 'run-002', startTime: '2025-04-23T06:30:00Z', endTime: '2025-04-23T06:33:44Z', status: 'success', logs: ['[06:30:00] SparkSession initialized', '[06:33:44] Pipeline completed successfully ✓'], recordsProcessed: 1241005, duration: '3m 44s' }] },
      { id: 'pipe-002', name: 'Product Catalog Sync', description: 'Sync product master data from Oracle ERP to HDFS Parquet', status: 'success', sourceType: 'oracle', targetType: 'hdfs', sourceName: 'Oracle ERP (ERP.PRODUCT_MASTER)', targetPath: 'hdfs://namenode:9000/data/products/catalog/', createdAt: '2025-03-20T14:00:00Z', updatedAt: '2025-04-23T09:00:00Z', lastRunAt: '2025-04-23T09:00:00Z', code: PRODUCT_SYNC_CODE, tags: ['product', 'sync', 'hdfs'], flowType: 'new', runs: [{ id: 'run-003', startTime: '2025-04-23T09:00:00Z', endTime: '2025-04-23T09:08:30Z', status: 'success', logs: ['[09:00:00] SparkSession initialized', '[09:08:30] Products synced: 85,234 ✓'], recordsProcessed: 85234, duration: '8m 30s' }] },
      { id: 'pipe-003', name: 'Transaction History Load', description: 'Load historical transaction data from Oracle to Delta Lake', status: 'failed', sourceType: 'oracle', targetType: 'spark-delta', sourceName: 'Oracle PROD (FINANCE.TRANSACTIONS)', targetPath: '/data/delta/dwh/transactions', createdAt: '2025-04-01T10:00:00Z', updatedAt: '2025-04-24T03:00:00Z', lastRunAt: '2025-04-24T03:00:00Z', code: `from pyspark.sql import SparkSession\n# Transaction History Pipeline\nspark = SparkSession.builder.appName("TransactionHistory").getOrCreate()\n# ERROR: ORA-12541: TNS:no listener`, tags: ['finance', 'transactions', 'historical'], flowType: 'new', runs: [{ id: 'run-004', startTime: '2025-04-24T03:00:00Z', endTime: '2025-04-24T03:12:05Z', status: 'failed', logs: ['[03:00:00] SparkSession initialized', '[03:00:02] Connecting to Oracle PROD...', '[03:00:15] Retry 1/3...', '[03:00:30] Retry 2/3...', '[03:00:45] Retry 3/3...', '[03:12:05] ERROR: ORA-12541: TNS:no listener - Connection refused', '[03:12:05] Pipeline FAILED ✗'], recordsProcessed: null, duration: '12m 05s' }] },
    ],
  },
  {
    id: 'proj-002',
    name: 'Sales Analytics',
    description: 'Real-time sales data processing pipeline for regional analytics dashboard',
    color: '#10b981',
    createdAt: '2025-03-25T09:00:00Z',
    sharedWith: [],
    sources: [
      { id: 'src-003', name: 'MySQL Sales DB', type: 'mysql', host: 'mysql-prod.internal', port: 3306, database: 'sales_db', username: 'analytics_ro', status: 'connected', createdAt: '2025-03-25T10:00:00Z', lastTestedAt: '2025-04-24T07:00:00Z' },
      { id: 'src-004', name: 'CSV Reports - S3', type: 's3', filePath: 's3://company-raw-data/reports/', status: 'connected', createdAt: '2025-04-01T09:00:00Z', lastTestedAt: '2025-04-20T15:00:00Z' },
    ],
    pipelines: [
      { id: 'pipe-004', name: 'Daily Sales Summary', description: 'Aggregate daily sales by region and product category', status: 'running', sourceType: 'mysql', targetType: 's3', sourceName: 'MySQL Sales DB (sales_transactions)', targetPath: 's3a://company-data-lake/sales/daily-summary/', createdAt: '2025-04-01T10:00:00Z', updatedAt: '2025-04-24T05:00:00Z', lastRunAt: '2025-04-24T05:00:00Z', code: SALES_SUMMARY_CODE, tags: ['sales', 'daily', 'aggregation'], flowType: 'new', runs: [{ id: 'run-005', startTime: '2025-04-24T05:00:00Z', endTime: null, status: 'running', logs: ['[05:00:00] SparkSession initialized', '[05:00:05] Connecting to MySQL...', '[05:00:08] Reading sales data...'], recordsProcessed: null, duration: null }] },
      { id: 'pipe-005', name: 'Regional Performance', description: 'Weekly regional sales performance aggregation', status: 'success', sourceType: 'mysql', targetType: 'spark-parquet', sourceName: 'MySQL Sales DB (regional_sales)', targetPath: '/data/parquet/analytics/regional/', createdAt: '2025-04-05T10:00:00Z', updatedAt: '2025-04-24T00:00:00Z', lastRunAt: '2025-04-24T00:00:00Z', code: `from pyspark.sql import SparkSession\nfrom pyspark.sql import functions as F\nspark = SparkSession.builder.appName("RegionalPerformance").getOrCreate()\nspark.stop()`, tags: ['sales', 'regional', 'weekly'], flowType: 'new', runs: [{ id: 'run-006', startTime: '2025-04-24T00:00:00Z', endTime: '2025-04-24T00:05:06Z', status: 'success', logs: ['[00:00:00] SparkSession initialized', '[00:05:06] Pipeline completed ✓'], recordsProcessed: 320450, duration: '5m 06s' }] },
    ],
  },
  {
    id: 'proj-003',
    name: 'Customer 360',
    description: 'Unified customer data platform — merge data from CRM, Oracle, and APIs',
    color: '#8b5cf6',
    createdAt: '2025-04-10T10:00:00Z',
    sharedWith: [
      { userId: 'user-003', email: 'james.park@company.io', name: 'James Park' },
    ],
    sources: [
      { id: 'src-005', name: 'Oracle CRM', type: 'oracle', host: 'oracle-crm.internal', port: 1521, database: 'CRMDB', schema: 'C360', username: 'c360_reader', status: 'connected', createdAt: '2025-04-10T11:00:00Z', lastTestedAt: '2025-04-23T16:00:00Z' },
      { id: 'src-006', name: 'JSON API Export', type: 'json', filePath: '/data/api-exports/customer-events/', status: 'connected', createdAt: '2025-04-12T09:00:00Z', lastTestedAt: '2025-04-21T10:00:00Z' },
    ],
    pipelines: [
      { id: 'pipe-006', name: 'Customer Profile Builder', description: 'Build unified customer 360 profile from all sources', status: 'pending', sourceType: 'oracle', targetType: 'spark-delta', sourceName: 'Oracle CRM (C360.CUSTOMER_PROFILE)', targetPath: '/data/delta/c360/profiles', createdAt: '2025-04-15T10:00:00Z', updatedAt: '2025-04-15T10:00:00Z', lastRunAt: null, code: `from pyspark.sql import SparkSession\nfrom pyspark.sql import functions as F\n\n# Customer 360 Profile Builder\nspark = SparkSession.builder.appName("Customer360").getOrCreate()\nprint("Pipeline ready to run")\nspark.stop()`, tags: ['customer360', 'profile', 'unified'], flowType: 'new', runs: [] },
    ],
  },
];

const AppContext = createContext<AppContextType | undefined>(undefined);

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<RegisteredUser | null>(null);
  const [users, setUsers] = useState<RegisteredUser[]>(INITIAL_USERS);
  const [projects, setProjects] = useState<Project[]>(MOCK_PROJECTS);

  const user = currentUser
    ? { name: `${currentUser.firstName} ${currentUser.lastName}`, email: currentUser.email, role: currentUser.role }
    : null;

  const login = (username: string, password: string): boolean => {
    const found = users.find(u => u.username === username && u.password === password);
    if (found) {
      setIsAuthenticated(true);
      setCurrentUser(found);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const register = (data: Omit<RegisteredUser, 'id' | 'role'>): { success: boolean; error?: string } => {
    if (users.find(u => u.username === data.username)) {
      return { success: false, error: 'Username already exists.' };
    }
    if (users.find(u => u.email === data.email)) {
      return { success: false, error: 'Email is already registered.' };
    }
    if (data.password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }
    const newUser: RegisteredUser = { id: generateId(), ...data, role: 'Data Engineer' };
    setUsers(prev => [...prev, newUser]);
    setIsAuthenticated(true);
    setCurrentUser(newUser);
    return { success: true };
  };

  const forgotPassword = (email: string): boolean => {
    return users.some(u => u.email === email);
  };

  const lookupUserByEmail = (email: string): RegisteredUser | null => {
    return users.find(u => u.email === email) ?? null;
  };

  const shareProject = (projectId: string, email: string): 'ok' | 'not-found' | 'already-shared' | 'self' => {
    const targetUser = lookupUserByEmail(email);
    if (!targetUser) return 'not-found';
    if (targetUser.id === currentUser?.id) return 'self';
    const project = projects.find(p => p.id === projectId);
    if (!project) return 'not-found';
    if (project.sharedWith.some(s => s.userId === targetUser.id)) return 'already-shared';
    const shared: SharedUser = {
      userId: targetUser.id,
      email: targetUser.email,
      name: `${targetUser.firstName} ${targetUser.lastName}`,
    };
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, sharedWith: [...p.sharedWith, shared] } : p
    ));
    return 'ok';
  };

  const unshareProject = (projectId: string, userId: string) => {
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, sharedWith: p.sharedWith.filter(s => s.userId !== userId) } : p
    ));
  };

  const getProject = (id: string) => projects.find(p => p.id === id);

  const createProject = (data: { name: string; description: string; color: string }): Project => {
    const newProject: Project = {
      id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
      pipelines: [],
      sources: [],
      sharedWith: [],
    };
    setProjects(prev => [...prev, newProject]);
    return newProject;
  };

  const deleteProject = (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  const createPipeline = (projectId: string, data: Omit<Pipeline, 'id' | 'status' | 'runs' | 'createdAt' | 'updatedAt' | 'lastRunAt'>, initialStatus?: PipelineStatus): Pipeline | null => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return null;
    const newPipeline: Pipeline = {
      id: generateId(),
      ...data,
      status: initialStatus ?? 'pending',
      runs: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastRunAt: null,
    };
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, pipelines: [...p.pipelines, newPipeline] } : p));
    return newPipeline;
  };

  const updatePipeline = (projectId: string, pipelineId: string, data: Partial<Omit<Pipeline, 'id' | 'runs' | 'createdAt'>>) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        pipelines: p.pipelines.map(pl =>
          pl.id === pipelineId ? { ...pl, ...data, updatedAt: new Date().toISOString() } : pl
        ),
      };
    }));
  };

  const deletePipeline = (projectId: string, pipelineId: string) => {
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, pipelines: p.pipelines.filter(pl => pl.id !== pipelineId) } : p
    ));
  };

  const updatePipelineRun = (projectId: string, pipelineId: string, run: PipelineRun) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        pipelines: p.pipelines.map(pl => {
          if (pl.id !== pipelineId) return pl;
          const existingRunIdx = pl.runs.findIndex(r => r.id === run.id);
          const newRuns = existingRunIdx >= 0
            ? pl.runs.map(r => r.id === run.id ? run : r)
            : [run, ...pl.runs];
          return { ...pl, runs: newRuns };
        }),
      };
    }));
  };

  const updatePipelineStatus = (projectId: string, pipelineId: string, status: PipelineStatus, lastRunAt?: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id !== projectId) return p;
      return {
        ...p,
        pipelines: p.pipelines.map(pl =>
          pl.id === pipelineId ? { ...pl, status, lastRunAt: lastRunAt ?? pl.lastRunAt, updatedAt: new Date().toISOString() } : pl
        ),
      };
    }));
  };

  const saveSource = (projectId: string, data: Omit<Source, 'id' | 'createdAt' | 'lastTestedAt' | 'status'>): Source | null => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return null;
    const newSource: Source = {
      id: generateId(),
      ...data,
      status: 'connected',
      createdAt: new Date().toISOString(),
      lastTestedAt: new Date().toISOString(),
    };
    setProjects(prev => prev.map(p => p.id === projectId ? { ...p, sources: [...p.sources, newSource] } : p));
    return newSource;
  };

  const deleteSource = (projectId: string, sourceId: string) => {
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, sources: p.sources.filter(s => s.id !== sourceId) } : p
    ));
  };

  return (
    <AppContext.Provider value={{
      isAuthenticated, currentUser, user, projects,
      login, logout, register, forgotPassword, lookupUserByEmail,
      shareProject, unshareProject,
      getProject, createProject, deleteProject,
      createPipeline, updatePipeline, deletePipeline, updatePipelineRun, updatePipelineStatus,
      saveSource, deleteSource,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}